'use strict';
// Local data reader. No workbook scripts, external relationships or calculation.
const spreadsheets=(()=>{
  const utf8=new TextDecoder('utf-8',{fatal:true});
  const invalid=()=>{throw Error('Tệp không hợp lệ. Hãy lưu lại dưới dạng XLSX hoặc CSV UTF-8.');};
  const limit=()=>{throw Error('Bảng quá lớn. Hãy chia nhỏ danh sách trước khi nhập.');};
  function csv(text){
    const rows=[];
    let val='',row=[],quoted=false;
    const header=text.split(/\r?\n/,1)[0].replace(/"(?:[^"]|"")*"/g,'');
    const sep=[',',';','\t'].sort((a,b)=>header.split(b).length-header.split(a).length)[0];
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'){
        if(quoted&&text[i+1]==='"'){val+='"';i++;}
        else quoted=!quoted;
      }else if(!quoted&&ch===sep){row.push(val);val='';}
      else if(!quoted&&(ch==='\n'||ch==='\r')){
        if(ch==='\r'&&text[i+1]==='\n')i++;
        row.push(val);rows.push(row);row=[];val='';
      }else val+=ch;
      if(row.length>512||rows.length>10001||val.length>32768)limit();
    }
    if(quoted)invalid();
    rows.push([...row,val]);return rows;
  }
  function archive(bytes){
    const view=new DataView(bytes.buffer);
    const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    let end=bytes.length-22;
    while(end>=0&&end>=bytes.length-65557&&u32(end)!==0x06054b50)end--;
    if(end<0||end<bytes.length-65557)invalid();
    const entries=new Map();
    let pos=u32(end+16);
    for(let n=u16(end+10);n>0;n--){
      if(u32(pos)!==0x02014b50)invalid();
      const len=u16(pos+28);
      const name=utf8.decode(bytes.subarray(pos+46,pos+46+len));
      entries.set(name,pos);
      pos+=46+len+u16(pos+30)+u16(pos+32);
    }
    return async name=>{
      if(!entries.has(name))return null;
      const p=entries.get(name),start=u32(p+42),method=u16(p+10),length=u32(p+24);
      if(length>16*1024*1024)limit();
      if(u32(start)!==0x04034b50||u16(p+8)&1)invalid();
      const from=start+30+u16(start+26)+u16(start+28);
      let data=bytes.subarray(from,from+u32(p+20));
      if(method===8){
        const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        data=new Uint8Array(length);
        let size=0;
        for(;;){
          const {value,done}=await reader.read();
          if(done)break;
          if(size+value.length>length){await reader.cancel();invalid();}
          data.set(value,size);size+=value.length;
        }
        if(size!==length)invalid();
      }else if(method!==0)invalid();
      if(data.length!==length||crc32(data)!==u32(p+16))invalid();
      const xml=utf8.decode(data);
      if(/<!DOCTYPE/i.test(xml))invalid();
      const doc=new DOMParser().parseFromString(xml,'application/xml');
      if(doc.querySelector('parsererror'))invalid();
      return doc;
    };
  }
  const all=(doc,key)=>Array.from(doc?.getElementsByTagNameNS('*',key)||[]);
  const content=node=>all(node,'t').map(v=>v.textContent).join('');
  async function xlsx(bytes){
    const get=archive(bytes);
    const book=await get('xl/workbook.xml'),rels=await get('xl/_rels/workbook.xml.rels');
    const paths=new Map(all(rels,'Relationship').filter(r=>!r.hasAttribute('TargetMode')||r.getAttribute('TargetMode')==='Internal')
      .map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
    const shared=all(await get('xl/sharedStrings.xml'),'si').map(content);
    const styles=await get('xl/styles.xml');
    const formats=new Map(all(styles,'numFmt').map(f=>[f.getAttribute('numFmtId'),f.getAttribute('formatCode')]));
    const styleIds=all(all(styles,'cellXfs')[0],'xf').map(f=>f.getAttribute('numFmtId'));
    const dateBase=Date.UTC(1899,11,30);
    const is1904=/^(1|true)$/.test(all(book,'workbookPr')[0]?.getAttribute('date1904'));
    function cellValue(cell){
      const t=cell.getAttribute('t');
      if(t==='inlineStr')return content(cell);
      const raw=all(cell,'v')[0]?.textContent||'';
      if(!raw||t==='e')return '';
      if(t==='s')return shared[Number(raw)]??'';
      const id=styleIds[+cell.getAttribute('s')],fmt=formats.get(id)||'';
      if(!t||t==='n'){
        if(/^0+$/.test(fmt)&&/^\d+$/.test(raw))return raw.padStart(fmt.length,'0');
        if((+id>=14&&+id<=17||+id===22||/d+[/.-]m+[/.-]y+|y+[/.-]m+[/.-]d+|m+[/.-]d+[/.-]y+/i.test(fmt))&&Number.isFinite(+raw)){
          const date=new Date(dateBase+(Math.floor(+raw)+(is1904?1462:0))*86400000);
          return date.toISOString().slice(0,10).split('-').reverse().join('/');
        }
      }
      return raw;
    }
    const sheets=[];
    for(const node of all(book,'sheet')){
      const id=Array.from(node.attributes).find(a=>a.localName==='id')?.value;
      const path=paths.get(id);
      if(!path)continue;
      const key=path.startsWith('/')?path.slice(1):'xl/'+path.replace(/^\.\//,'');
      if(!key.startsWith('xl/worksheets/'))continue;
      sheets.push({name:node.getAttribute('name'),read:async()=>{
        const sheet=await get(key);
        const rows=[];
        for(const r of all(sheet,'row')){
          const row=[];
          for(const cell of all(r,'c')){
            const letters=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
            const idx=letters?[...letters].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1:row.length;
            const value=cellValue(cell);
            if(value==='')continue;
            if(idx>=512)limit();
            row[idx]=value;
          }
          if(row.length)rows.push(row);
          if(rows.length>10001)limit();
        }
        return rows;
      }});
    }
    if(!sheets.length)invalid();
    return sheets;
  }
  async function read(file){
    if(file.size>25*1024*1024)limit();
    try{
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(/\.xlsx$/i.test(file.name))return await xlsx(bytes);
      if(!/\.csv$/i.test(file.name))invalid();
      const rows=csv(utf8.decode(bytes));
      return [{name:file.name,read:async()=>rows}];
    }catch(e){
      if(e.message.startsWith('Bảng quá'))throw e;
      invalid();
    }
  }
  return {read};
})();
