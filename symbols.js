'use strict';
// A single SVG renderer for the editor and the standalone file. Imported project
// data is never parsed as SVG markup, including text and dimension labels.
const NS='http://www.w3.org/2000/svg';
function svgNode(tag,attrs={},text){
  const el=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  if(text!==undefined)el.textContent=text;
  return el;
}
const symbolLibrary={
  gate:['Cổng',120,52,'#0b6966',`<rect x="2" y="24" width="9" height="21" rx="1"/><rect x="89" y="24" width="9" height="21" rx="1"/>
  <path d="M11 35L39 7M89 35L61 7" stroke-width="4"/><path d="M11 35H89M39 7Q50 18 50 35Q50 18 61 7" stroke-dasharray="3 2" fill="none"/>`],
  wall:['Tường',180,18,'#526781',`<rect x="1" y="20" width="98" height="10" fill="#c7d0dc"/><path d="M1 25H99M17 20V25M50 20V25M83 20V25M33 25V30M66 25V30" stroke-width="1"/>`],
  fence:['Hàng rào',180,35,'#926643',`<path d="M3 20H97M3 31H97" stroke-width="4"/>`+
    Array.from({length:8},(_,i)=>'<path d="M'+(i*13+5)+' 12v26" stroke-width="5"/>').join('')],
  desk:['Bàn ghế',104,74,'#9f653b',`<rect x="19" y="10" width="62" height="30" rx="5" fill="#f8dbaf"/><path d="M29 3H44M56 3H71M29 47H44M56 47H71" stroke-width="6"/>`],
  chair:['Ghế',44,45,'#465f92',`<rect x="29" y="7" width="42" height="37" rx="6" fill="#dbe7ff"/><path d="M28 10Q50 1 72 10" stroke-width="6"/>`],
  tree:['Cây xanh',70,70,'#197358',`<path d="M50 6Q71 -3 69 16Q83 26 66 36Q59 54 43 43Q24 47 30 30Q15 14 38 13Q39 2 50 6Z" fill="#a4db9c"/><path d="M50 37V16M50 29L41 22M50 24L58 17" fill="none"/>`],
  house:['Nhà',132,94,'#a34c36',`<rect x="21" y="17" width="58" height="29" rx="1" fill="#fff1d3"/><path d="M14 21L50 1L86 21Z" fill="currentColor"/><path d="M44 46V29H56V46M29 29H36V36H29ZM64 29H71V36H64Z"/>`],
  car:['Ô tô',92,52,'#275ba0',`<rect x="9" y="8" width="82" height="34" rx="11" fill="currentColor"/><path d="M27 12L34 38H25Q17 25 27 12M67 12L61 38H71Q79 25 67 12M36 11H58V14H36ZM36 36H58V39H36Z" fill="white" stroke="none"/>`],
  sign:['Biển báo',60,75,'#ba3825',`<path d="M50 30V48" stroke-width="4"/><path d="M50 2L69 34H31Z" stroke-width="4" fill="#ffdd7b"/><path d="M50 13V23M50 28V29" stroke-width="4"/>`],
  camera:['Camera',76,52,'#2d435c',`<path d="M28 4L78 18L73 34L23 20Z" fill="currentColor"/><path d="M78 20L88 18L82 39L74 31ZM45 27V38H23V46" stroke-width="4"/>`]
};
const drawModes={select:'Chọn',pan:'Di chuyển',line:'Đường',curve:'Đường cong',dashed:'Đứt nét',arrow:'Mũi tên',dimension:'Kích thước',text:'Chữ'};
function symbolIcon(type,color){
  const icon=svgNode('svg',{viewBox:'0 0 100 50',color,fill:'white',stroke:'currentColor','stroke-width':2.3,'stroke-linecap':'round','stroke-linejoin':'round'});
  icon.innerHTML=symbolLibrary[type][4];
  return icon;
}
const isPath=o=>['line','curve','arrow','dimension'].includes(o.type);
function transformOf(o){return 'translate('+o.x+' '+o.y+') rotate('+o.angle+')';}
function endpoints(o){
  const a=o.angle*Math.PI/180,dx=Math.cos(a)*o.width/2,dy=Math.sin(a)*o.width/2;
  return [[o.x-dx,o.y-dy],[o.x+dx,o.y+dy]];
}
function labelNode(text,x,y,size,color){
  return svgNode('text',{x,y,fill:color,'font-size':size,'font-weight':'600','font-family':'Arial, sans-serif',
    'text-anchor':'middle','dominant-baseline':'central',stroke:'white','stroke-width':size*.13,'paint-order':'stroke'},text);
}
function graphic(o,editing){
  const group=svgNode('g',{transform:transformOf(o),fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
  const x=o.width/2,y=o.height/2;
  if(isPath(o)){
    const path='M '+(-x)+' 0 '+(o.type==='curve'?'Q 0 '+(o.bend*2)+' ':'L ')+x+' 0';
    if(editing)group.append(svgNode('path',{d:path,stroke:'transparent','stroke-width':Math.max(18,o.weight)}));
    group.append(svgNode('path',{d:path,stroke:o.color,'stroke-width':o.weight,'stroke-dasharray':o.dash?'12 9':'none'}));
    if(o.type==='dimension'||o.type==='arrow'){
      const len=Math.min(x*.75,10+o.weight*1.6);
      const tip='M '+x+' 0 l '+(-len)+' '+len*.46+' v '+(-len*.92)+' Z';
      group.append(svgNode('path',{d:tip,fill:o.color}));
      if(o.type==='dimension'){
        group.append(svgNode('path',{d:tip,transform:'rotate(180)',fill:o.color}),
          svgNode('path',{d:'M '+(-x)+' -16v32 M '+x+' -16v32',stroke:o.color,'stroke-width':2}));
      }
    }
    if(o.label)group.append(labelNode(o.label,0,(o.type==='curve'?o.bend:0)-20,23,o.color));
  }else if(o.type==='text'){
    const line=labelNode(o.label||'Chú thích',0,0,o.height*.8,o.color);
    line.setAttribute('textLength',o.width);
    line.setAttribute('lengthAdjust','spacingAndGlyphs');
    group.append(line);
  }else if(o.type==='background'){
    group.append(svgNode('image',{href:o.src,x:-x,y:-y,width:o.width,height:o.height,
      preserveAspectRatio:'xMidYMid meet',opacity:o.fade/100}));
  }else{
    const icon=symbolIcon(o.type,o.color);
    for(const [k,v] of Object.entries({x:-x,y:-y,width:o.width,height:o.height,preserveAspectRatio:'none'}))icon.setAttribute(k,v);
    group.append(icon);
    if(o.label)group.append(labelNode(o.label,0,y+17,21,o.color));
  }
  if(editing&&!isPath(o))group.append(svgNode('rect',{x:-x,y:-y,width:o.width,height:o.height,fill:'transparent'}));
  return group;
}
