'use strict';
const pages={dashboard:'Sales dashboard',overview:'Adidas overview',sales:'Seasonal sales',quarter:'Sales by quarter',region:'Sales by state',category:'Units sold by category',gender:'Units sold by gender',forecast:'Sales forecast'};
const tabs={dashboard:'Dashboard',overview:'Overview & channels',sales:'Seasonal sales',quarter:'Quarterly sales',region:'Regional sales',category:'Product categories',gender:'Gender mix',forecast:'Forecast'};
const category=['Running','Sportswear','Originals','TERREX','Football','Swim','Walking','Training','Tennis','Cricket'];
const season=['Winter','Spring','Summer','Autumn'],channel=['Online','Outlet','In-store'],regions=['West','Midwest','Northeast','South','Southeast'];
const places=[['California',0],['Washington',0],['Oregon',0],['Illinois',1],['Michigan',1],['Ohio',1],['New York',2],['Massachusetts',2],['Pennsylvania',2],['Texas',3],['Oklahoma',3],['Louisiana',3],['Florida',4],['Georgia',4],['North Carolina',4]];
const regionColors=['#0054ed','#0b1323','#15758a','#516992','#499ede'],channelColors=['#0054ed','#101722','#799bbf'];
const years=['2024','2025'],model=[],F={year:'',season:'',category:'',region:'',state:'',channel:''};
let page='sales';let seed=872419;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
for(const year of years)for(const [s,ss] of season.entries())for(const [g,cat] of category.entries())for(const [p,[state,z]] of places.entries())for(const [c,ch] of channel.entries()){
 // Simulate demand directly for each cell, without a source table.
 const demand=[153,98,79,56,39,25,18,15,13,8][g];
 const market=[1.40,.91,.72,1.17,.92,.85,1.33,.98,.93,1.31,.71,.69,1.20,.89,.95][p];
 const seasonality=[1.02,.97,1.16,1.08][s];
 const trend=year===years[0]?1:[1.14,1.04,1.11,1.19,1.08,1.03,1.02,1.15,1.09,.96][g];
 const lift=cat==='Swim'&&s===2?2.08:cat==='TERREX'&&s===0?1.49:cat==='Football'&&s===3?1.25:1;
 const channelMix=[1.24,.83,1.02][c]*(c===0&&year===years[1]?1.08:1);
 const units=Math.round(demand*market*seasonality*channelMix*trend*lift*(.71+.58*random()));
 const basePrice=[102,61,94,129,78,42,67,53,82,58][g];
 const cents=Math.round(basePrice*[.98,.76,1.04][c]*(.88+.25*random())*(year===years[1]?1.035:1)*100);
 const monthSets=[[12,1,2],[3,4,5],[6,7,8],[9,10,11]];
 const weights=[[.42,.31],[.28,.33],[.31,.36],[.28,.31]][s];
 const first=Math.round(units*(weights[0]+.07*(random()-.5)));
 const second=Math.round(units*(weights[1]+.07*(random()-.5)));
 const styleCount=[134,101,87,62,54,41,31,26,21,14][g];
 [first,second,units-first-second].forEach((count,j)=>{
  const month=monthSets[s][j],quarter='Q'+Math.ceil(month/3),retailer=['Retailer A','Retailer B','Retailer C','Retailer D'][(p+c+g+j)%4];
  const men=Math.round(count*([.51,.46,.49,.57,.64,.43,.48,.53,.49,.61][g]+.17*(random()-.5)));
  [men,count-men].forEach((qty,k)=>{if(qty)model.push({year,season:ss,category:cat,region:regions[z],state,channel:ch,month,quarter,gender:k?'Women':'Men',retailer,style:cat+'-'+k+'-'+((19*p+7*c+5*j+s+Number(year))%styleCount),units:qty,revenue:qty*cents})});
 });
}
const $=id=>document.getElementById(id),nf=new Intl.NumberFormat('en-US'),money=n=>'$'+nf.format(Math.round(n/100)),compact=n=>n<1e5?money(n):'$'+(n>=1e8?(n/1e8).toFixed(2)+'M':(n/1e5).toFixed(1)+'k'),percent=(a,b)=>(b?100*a/b:0).toFixed(1)+'%';
function aggregate(rows,key){const groups=new Map();for(const r of rows){const name=r[key];if(!groups.has(name))groups.set(name,{name,units:0,revenue:0});const a=groups.get(name);a.units+=r.units;a.revenue+=r.revenue}return [...groups.values()]}
function filtered(){return model.filter(r=>Object.keys(F).every(k=>!F[k]||r[k]===F[k]))}
const chart=(title,body,cls='')=>'<section class="panel '+cls+'"><h3>'+title+'</h3>'+body+'</section>';
const clickAttr=(k,v)=>' class="hit" role="button" tabindex="0" data-key="'+k+'" data-value="'+v+'" aria-label="Filter '+v+'"';
const buttonAttr=(k,v)=>' data-key="'+k+'" data-value="'+v+'"';
function bind(){document.querySelectorAll('[data-key]').forEach(el=>{const action=()=>{const k=el.dataset.key,v=el.dataset.value;F[k]=F[k]===v?'':v;if(k==='region')F.state='';draw();document.querySelector('select[data-field="'+k+'"]')?.focus()};el.onclick=action;if(el.tagName.toLowerCase()!=='button')el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action()}}})}
const captions={sales:'I compared seasonal revenue with product demand to see when an inventory decision mattered most. The line follows the calendar. The funnel ranks the same seasons by sales.',category:'My original report ranked product categories by units sold. Reading the volume ranking alongside revenue helps distinguish a high-volume line from a higher-priced one.',region:'I compared US state sales and grouped the states by commercial region. The columns rank revenue while the map shows where that demand is concentrated.',channel:'I compared online, outlet and in-store purchases. The donut recreates the sales-method breakdown from my Adidas Overview page. Revenue and revenue per unit add context to each channel’s share of volume.'};
function salesView(rows){
 const t=aggregate(rows,'season'),max=Math.max(...t.map(x=>x.revenue))*1.18, ceiling=Math.ceil(max/10**Math.floor(Math.log10(max)) * 2)/2 *10**Math.floor(Math.log10(max));
 const xy=t.map((r,k)=>[t.length===1?280:65+k*435/(t.length-1),202-151*r.revenue/ceiling]);
 const line='<svg viewBox="0 0 555 251" aria-label="Seasonal sales in US dollars">'+[0,.25,.5,.75,1].map(v=>'<line class="axis" x1="60" x2="522" y1="'+(202-v*151)+'" y2="'+(202-v*151)+'"/><text x="56" y="'+(206-v*151)+'" text-anchor="end" font-size="12">'+(v?compact(v*ceiling):'$0')+'</text>').join('')+'<polyline points="'+xy.map(a=>a.join(',')).join(' ')+'" fill="none" stroke="#0054ed" stroke-width="3"/>'+xy.map(([x,y],k)=>'<g'+clickAttr('season',t[k].name)+'><title>'+t[k].name+' · '+money(t[k].revenue)+'</title><circle cx="'+x+'" cy="'+y+'" r="11" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#0054ed"/><text x="'+x+'" y="'+(y-12)+'" text-anchor="middle" font-size="13">'+compact(t[k].revenue)+'</text><text x="'+x+'" y="230" text-anchor="middle" font-size="14">'+t[k].name+'</text></g>').join('')+'</svg>';
 const ranked=t.slice().sort((a,b)=>b.revenue-a.revenue);
 return '<div class="duo">'+chart('Seasonal Sales',line+'<p class="caption">Select a point to filter the report.</p>')+chart('Sales by season','<div class="funnel">'+ranked.map(x=>'<button'+buttonAttr('season',x.name)+'>'+x.name+' · '+compact(x.revenue)+'<i style="width:'+percent(x.revenue,ranked[0].revenue)+'"></i></button>').join('')+'</div><img class="seasimg" alt="" src="assets/season.webp">')+'</div>'
}
function categoryView(rows){const t=aggregate(rows,'category').sort((a,b)=>b.units-a.units);return '<div class="categorylayout">'+chart('Units Sold by Category',t.map((r,k)=>'<button class="barbutton"'+buttonAttr('category',r.name)+'><span>'+r.name+'</span><i style="width:'+percent(r.units,t[0].units)+';background:'+palette[category.indexOf(r.name)]+'"></i><b>'+nf.format(r.units)+'</b></button>').join('')+'<p class="caption">Units sold · descending order</p>')+'<div class="photos">'+['running','sportswear','terrex','football'].map(n=>'<img alt="'+n+' product from the original report" src="assets/'+n+'.webp">').join('')+'</div></div>'}
function regionView(rows){
 const t=aggregate(rows,'state').sort((a,b)=>b.revenue-a.revenue),w=760,bar=Math.min(64,680/t.length),max=t[0].revenue;
 const cols='<div class="statescroll"><svg viewBox="0 0 760 180" aria-label="States ranked by sales">'+t.map((r,k)=>{const x=36+k*680/t.length,h=86*r.revenue/max;return '<g'+clickAttr('state',r.name)+'><title>'+r.name+' · '+money(r.revenue)+'</title><rect x="'+x+'" y="'+(104-h)+'" width="'+bar*.7+'" height="'+h+'" fill="'+regionColors[places.find(t=>t[0]===r.name)[1]]+'"/><text x="'+(x+5)+'" y="118" transform="rotate(36 '+(x+5)+' 118)" font-size="11">'+r.name+'</text></g>'}).join('')+'</svg></div>';
 const map='<svg class="map" viewBox="0 0 635 '+mapHeight+'" aria-label="US map of sales in represented states">'+Object.entries(boundaries).map(([n,b])=>'<path d="'+b.p+'" fill="#e1e6ed" stroke="white" stroke-width=".9"/>').join('')+t.map(r=>{const [x,y]=boundaries[r.name].c,idx=places.find(t=>t[0]===r.name)[1];return '<g'+clickAttr('state',r.name)+'><title>'+r.name+' · '+money(r.revenue)+'</title><circle cx="'+x+'" cy="'+y+'" r="'+(14*Math.sqrt(r.revenue/max))+'" fill="'+regionColors[idx]+'" fill-opacity=".83" stroke="#fff" stroke-width="1.5"/></g>'}).join('')+'</svg>';
 return '<div class="regionpanels">'+chart('Sales by State',cols)+chart('Total Sales by State',map+'<div class="regionlegend">'+regions.map((n,k)=>'<button class="legendbtn"'+buttonAttr('region',n)+'><i class="sw" style="background:'+regionColors[k]+'"></i>'+n+'</button>').join('')+'</div><p class="caption">Bubble area represents sales. Gray states have no records in the selection.</p>')+'</div>'
}
function channelView(rows){const t=aggregate(rows,'channel'),sum=t.reduce((a,r)=>a+r.units,0),c=2*Math.PI*69;let offset=0;const ring=t.map(r=>{const d=r.units/sum*c,s='<circle'+clickAttr('channel',r.name)+' cx="100" cy="100" r="69" fill="none" stroke="'+channelColors[channel.indexOf(r.name)]+'" stroke-width="37" stroke-dasharray="'+d+' '+(c-d)+'" stroke-dashoffset="'+(-offset)+'" transform="rotate(-90 100 100)"><title>'+r.name+' · '+nf.format(r.units)+' units</title></circle>';offset+=d;return s}).join('');
 return '<div class="duo">'+chart('Units sold by sales method','<div class="donutwrap"><svg viewBox="0 0 200 200">'+ring+'<text x="100" y="96" text-anchor="middle" font-family="Georgia" font-weight="bold">Units sold</text><text x="100" y="117" text-anchor="middle" font-size="14">by method</text></svg><div>'+t.map(r=>'<button class="legendbtn"'+buttonAttr('channel',r.name)+'><i class="sw" style="background:'+channelColors[channel.indexOf(r.name)]+'"></i>'+r.name+' · '+percent(r.units,sum)+'</button>').join('')+'</div></div>')+chart('Channel economics','<div class="chan">'+t.map(r=>'<div><strong>'+r.name+'</strong><div>'+money(r.revenue)+' sales</div><small>$'+(r.revenue/100/r.units).toFixed(2)+' per unit</small></div>').join('')+'</div>')+'</div>'
}
