'use strict';

// Brand colors are extended with contrasting shades for multi-series charts.
function theme(mark, rail, primary, edge, colors, plate='#fff') {
  const ink=colors.split(' ').map(code=>'#'+code);
  return {mark,rail,primary,edge,ink,plate};
}
const textile=theme('golden-tex','#201e1b','#724708','#efbe66',
  'bd831e 403731 96613d e6b954 52736e 916d77 675032 b99b81 27716a 493d4e c75a36 807853','#201e1b');
const badr=theme('buc','#09124f','#122363','#f4ce44',
  '172775 a12266 e5ae19 397bae 6c3583 179286 4460af d36b39 2a697d bb7aa0 743546 738c4c','#09124f');
const brands={
  deci:theme('deci','#142f54','#185e96','#80e0ea',
    '146498 de7649 189792 6e598c eaae37 5373a3 c45377 0a5860 8d933f 905840 587885 4a4690','#142f54'),
  triage:theme('triage','#24243f','#4c48ab','#bbb2ff',
    '5650b2 26998b e58749 72537e 2680a9 dd637d a99c49 457968 af679e 215d90 5c738f 725b46','#24243f'),
  meriskill:theme('meriskill','#0d3444','#026c7d','#7ee0da',
    '057f8c e88a4a 3b629f 754e99 34b398 b64866 d0a535 6c8a4b a06280 2a485f 846446 537a9e','#0d3444'),
  campaigns:theme('campaigns','#172c5c','#255abe','#ffcb55',
    '2967d4 e89c18 229071 d84b43 70549f 2095c6 c45583 887139 174f77 7475c5 4a8a46 b3674e','#172c5c'),
  'golden-tex':textile,clearance:textile,finance:textile,
  admissions:badr,buc:badr,
  hyperone:theme('hyperone','#062c59','#084f9f','#ff6469',
    '0854a2 e81d25 53a0db 143864 f27963 227f88 544a99 b24464 e6a51e 536b90 0f7369 98693b'),
  attrition:theme('attrition','#291d42','#633798','#d6b2ff',
    '7146a6 cb5a77 393261 e49c61 a88bd5 317892 74325e be5048 d4a135 3b6e73 505192 b84b94','#291d42'),
  carrefour:theme('carrefour','#00176a','#00158c','#ff555b',
    '00158c e72628 448add 058380 f38452 5260a8 91325d 8c709f 207296 ddad26 a55240 147660'),
  adidas:theme('adidas','#08090b','#0054ed','#4789ff',
    '0054ed 0e1521 7fa9db 40577c 1492a9 a2b2c8 2d4291 477683 496dd1 749ba7','#08090b'),
  collections:theme('collections','#102f40','#096765','#6de2c6',
    '07857c 4167a3 d7813c 5bb6c8 9f4c66 5c58a0 127d73 b55180 507591 b5953f 9f4551 36735d','#102f40'),
  airline:theme('airline','#132a3c','#175875','#ff9e57',
    '14567a e57226 2c9cab 203447 f4b45b 795a92 4279a4 c54f5d 3e8470 996748 675396 b08864','#132a3c'),
  'student-data':theme('student-data','#0a1c35','#085a97','#63ceff',
    '0989d9 501d78 ec972b 125182 4dbace 93559c 057e7a b04e57 536cb8 809252 b56024 6e4871','#0a1c35'),
  arib:theme('arib','#093e3b','#0a5952','#86e2c7',
    '116c62 55b69c 1b4050 d39541 3c829d 925887 b65557 58835b 574594 c1703e 728da0 b57a81','#093e3b'),
  sales:theme('sales','#1c2c48','#374a97','#95dac6',
    '4057aa 03847e eb8054 89b9af a14e79 4b84b3 404769 e1a71e 69609a cc5379 7d5d4c 65865f','#1c2c48')
};
function brandStyle(id) {
  const {rail,primary,edge,ink,plate}=brands[id];
  return `--rail:${rail};--primary:${primary};--edge:${edge};--series:${ink[0]};--plate:${plate}`;
}
function identity({id,mark:shortName}) {
  const mark=brands[id].mark;
  const img=(key,alt)=>`<img class="brand-image brand-${key}" src="${key==='adidas'?'adidas/assets/adidas.webp':'reports/'+key+'.png'}" alt="${alt}">`;
  if(['attrition','collections','student-data','deci','triage','meriskill','campaigns'].includes(mark)) {
    return `<span class="project-initials" role="img" aria-label="${shortName}">${shortName.slice(0,shortName.length===2?1:2)}<span>${shortName.slice(shortName.length===2?1:2)}</span></span>`;
  }
  if(mark==='arib')return '<span class="arib-mark">ARIB<span>DEBI</span></span>';
  if(mark==='sales')return '<svg class="sales-mark" viewBox="0 0 64 64" aria-label="Sales analysis"><path d="M14 20h36l5 35H9ZM24 21v-6a8 8 0 0 1 16 0v6" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><path d="M23 46V37M32 46V33M41 46V28" stroke="#95dac6" stroke-width="5"/></svg>';
  const labels={'golden-tex':'Golden Tex',carrefour:'Carrefour',hyperone:'HyperOne',buc:'Badr University in Cairo',airline:'Airline performance',adidas:'Adidas'};
  return img(mark,labels[mark]);
}

// Interpolate from white to the theme's dark primary and choose readable text.
function cellColors(id,level){
  const rgb=brands[id].primary.match(/[0-9a-f]{2}/gi).map(pair=>{
    const v=parseInt(pair,16);
    return Math.round(255-(255-v)*(.06+.94*level));
  });
  const luminance=rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  return `background:rgb(${rgb.join(',')});color:${luminance>.18?'#06080d':'#fff'}`;
}
