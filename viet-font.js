'use strict';
// IMG-17. Một số phông Windows (Georgia, Segoe Print…) thiếu chữ có hai dấu như "ầ", "ễ".
// Trình duyệt ghép tạm chữ đó từ phông khác nên từ bị rời, ví dụ "thầ y". Khi canvas đặt
// một phông thiếu dấu, đổi cả dòng sang phông cùng kiểu có đủ chữ trên chính máy này.
// Không tải phông, không đổi nội dung chữ. Phông người dùng tự nạp được giữ nguyên.
const vietFont=(()=>{
  const native=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'font');
  const serif=['Palatino Linotype','Cambria','Times New Roman','Noto Serif','Tinos'],sans=['Arial','Segoe UI','Roboto','Noto Sans','Helvetica'];
  const alike={'georgia':serif,'segoe print':['Comic Sans MS','Palatino Linotype',...sans],'segoe script':['Comic Sans MS','Palatino Linotype',...sans],
    'impact':['Arial Black','Arial',...sans],'comic sans ms':['Segoe UI',...sans],'trebuchet ms':sans,'courier new':['Consolas','Tahoma'],'cambria':serif,'palatino linotype':serif,'calibri':sans};
  const sample='ềừấỹặợẦỄ',known=new Map();
  let probe=null;
  function widths(name,text,back,weight=''){
    probe??=document.createElement('canvas').getContext('2d');
    native.set.call(probe,weight+' 80px "'+name+'",'+back);
    return Array.from(text,ch=>probe.measureText(ch).width);
  }
  // '' đủ chữ, 'missing' thiếu dấu Việt, 'absent' không có trên máy.
  function state(name){
    if(known.has(name))return known.get(name);
    const lacks=text=>{const a=widths(name,text,'monospace'),b=widths(name,text,'serif');return a.some((v,i)=>Math.abs(v-b[i])>.5);};
    const s=lacks('Wi')?'absent':lacks(sample)?'missing':'';
    known.set(name,s);return s;
  }
  function replacement(name){
    const list=alike[name.toLowerCase()];
    if(!list||state(name)!=='missing')return '';
    return list.find(f=>state(f)==='')||'';
  }
  // Arial 800–900 là tệp Arial Black riêng, không có chữ Việt. Khi độ đậm đó thiếu chữ mà
  // độ đậm 700 đủ thì hạ xuống 700 để cả dòng cùng một phông.
  const heavy=new Map();
  function lighter(name,weight){
    const key=weight+name;
    if(!heavy.has(key)){
      const lacks=w=>{const a=widths(name,sample,'monospace',w),b=widths(name,sample,'serif',w);return a.some((v,i)=>Math.abs(v-b[i])>.5);};
      heavy.set(key,lacks(weight)&&!lacks('700'));
    }
    return heavy.get(key);
  }
  const swapped=new Map();
  function fix(value){
    const text=String(value);
    if(swapped.has(text))return swapped.get(text);
    // Phần sau "…px " là danh sách phông, chỉ xét phông đầu tiên.
    const m=/^(.*?[\d.]+px(?:\/\S+)?\s+)("[^"]*"|'[^']*'|[^,]+)(.*)$/s.exec(text);
    let out=text;
    if(m){
      const first=m[2].trim().replace(/^["']|["']$/g,''),to=replacement(first),name=to||first,w=/\b[89]00\b/.exec(m[1]);
      if(to)out=m[1]+'"'+to+'"'+m[3];
      if(w&&lighter(name,w[0]))out=out.replace(w[0],'700');
    }
    if(swapped.size>400)swapped.clear();
    swapped.set(text,out);return out;
  }
  Object.defineProperty(CanvasRenderingContext2D.prototype,'font',{...native,set(value){native.set.call(this,fix(value));}});
  return Object.freeze({state,replacement,fix,forget:name=>{known.delete(name);heavy.clear();swapped.clear();},
    raw:(g,value)=>native.set.call(g,value)});
})();
