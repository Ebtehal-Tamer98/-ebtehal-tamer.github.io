'use strict';
Object.assign(F,{quarter:'',gender:'',retailer:''});
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const palette=['#0054ed','#0e1521','#7fa9db','#40577c','#1492a9','#a2b2c8','#2d4291','#477683','#496dd1','#749ba7'];
const segColor=['#101722','#1565ee'];
const colorFor=(key,name,colors)=>colors[fieldOptions(key).indexOf(name)%colors.length];
let growth=7;
const icons={
 dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 overview:'M12 3v9l8 5 M10 3a9 9 0 1 0 11 11',
 sales:'M3 18l5-7 5 3 7-9 M16 5h4v4',
 quarter:'M4 20V9h4v11z M10 20V4h4v16z M16 20v-8h4v8z',
 region:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15',
 category:'M3 5h17v3H3z M3 11h12v3H3z M3 17h7v3H3z',
 gender:'M3 18l5-9 5 3 7-7v14H3z M4 17l7-2 4 1 5-4',
 forecast:'M3 19V5 M3 19h18 M5 15l5-5 4 2 M14 12l3-4 M19 6l2-2'};
const pageStory={
 dashboard:'I built the original Power BI report to connect seasonal demand with assortment and regional sales. This dashboard brings those comparisons together using simulated US retail data.',
 overview:'The original overview compared purchasing channels, the product assortment and gender ranges. Here you can follow one retailer or channel through the entire report.',
 quarter:'I used quarterly comparisons to separate changes in product mix from changes in total sales. Select a quarter or a category to investigate the composition of revenue.',
 gender:'The gender labels refer to the marketed product range. Monthly unit volumes show when demand changed, while the share line shows how the mix changed.',
 forecast:'I explored a three-year sales outlook. Adjust the assumed growth rate to see how it compounds from the latest year in your selection.',
 ...captions};
const namedFields={year:'Year',region:'Region',state:'State',season:'Season',category:'Category',channel:'Sales method',quarter:'Quarter',gender:'Product range',retailer:'Retailer'};
function fieldOptions(k){switch(k){case 'year':return years;case 'region':return regions;case 'state':return places.filter(x=>!F.region||regions[x[1]]===F.region).map(x=>x[0]).sort();case 'season':return season;case 'category':return category;case 'channel':return channel;case 'quarter':return ['Q1','Q2','Q3','Q4'];case 'gender':return ['Men','Women'];case 'retailer':return ['Retailer A','Retailer B','Retailer C','Retailer D']}}
const svg=(w,h,content,label)=>'<svg role="img" aria-label="'+label+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
const txt=(x,y,value,anchor='middle',size=12)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'">'+value+'</text>';
const line=(x1,y1,x2,y2,attrs)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
const sorted=(rows,k,measure)=>aggregate(rows,k).sort((a,b)=>b[measure]-a[measure]);
const sum=(rows,k)=>rows.reduce((total,r)=>total+r[k],0);
function linkpanel(title,body,target){return '<section class="panel"><div class="panelhead"><h3>'+title+'</h3><a href="#'+target+'">Details</a></div>'+body+'</section>'}
function legend(items,colors){return '<div class="mixkey">'+items.map((x,i)=>'<span style="--sw:'+colors[i]+'">'+x+'</span>').join('')+'</div>'}
function timePoints(rows){const out=new Map();for(const r of rows){const id=r.year+'-'+String(r.month).padStart(2,'0');if(!out.has(id))out.set(id,{name:months[r.month-1]+' '+r.year,year:r.year,month:r.month,units:0,revenue:0,Men:0,Women:0});const a=out.get(id);a.units+=r.units;a.revenue+=r.revenue;a[r.gender]+=r.units}return [...out.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(e=>e[1])}
function plotSeries(points,format,{width=590,height=191,forecast=false}={}){
 const left=66,right=width-38,top=20,bottom=height-30,max=Math.max(1,...points.map(p=>p.value))*1.12;
 const x=i=>points.length===1?(left+right)/2:left+(right-left)*i/(points.length-1),y=v=>bottom-v/max*(bottom-top);
 let g=[0,.5,1].map(t=>line(left,y(t*max),right,y(t*max),'class="axis"')+txt(left-6,y(t*max)+4,format(max*t),'end',11)).join('');
 const coords=points.map((p,i)=>x(i)+','+y(p.value));
 if(points.length>1)g+='<polygon points="'+x(0)+','+bottom+' '+coords.join(' ')+' '+x(points.length-1)+','+bottom+'" fill="#8bb1ed" opacity=".23"/>';
 points.forEach((p,i)=>{if(i)g+=line(x(i-1),y(points[i-1].value),x(i),y(p.value),'stroke="'+(p.projected?'#0054ed':'#101722')+'" stroke-width="3" '+(p.projected?'stroke-dasharray="6 3"':''));g+='<circle cx="'+x(i)+'" cy="'+y(p.value)+'" r="'+(points.length>12?3:5)+'" fill="'+(p.projected?'#0054ed':'#101722')+'"><title>'+p.name+' · '+format(p.value)+'</title></circle>';if(i===0||i===points.length-1||i%Math.max(1,Math.ceil(points.length/5))===0)g+=txt(x(i),bottom+21,p.name,'middle',11);if(forecast)g+=txt(x(i),y(p.value)-10,format(p.value),'middle',12)});
 return svg(width,height,g,'Sales over time');
}
function miniBars(rows,key,measure,limit=5){const group=sorted(rows,key,measure).slice(0,limit);return group.map((r,i)=>'<button class="barbutton"'+buttonAttr(key,r.name)+'><span>'+r.name+'</span><i style="width:'+percent(r[measure],group[0][measure])+';background:'+colorFor(key,r.name,palette)+'"></i><b>'+(measure==='units'?nf.format(r.units):compact(r.revenue))+'</b></button>').join('')}
function bubbleMap(rows){const states=sorted(rows,'state','revenue');let g=Object.values(boundaries).map(b=>'<path d="'+b.p+'" fill="#e1e6ed" stroke="#fff" stroke-width="1.1"/>').join('');
 for(const r of states){const [x,y]=boundaries[r.name].c;g+='<g'+clickAttr('state',r.name)+'><title>'+r.name+' · '+money(r.revenue)+'</title><circle cx="'+x+'" cy="'+y+'" r="'+(15*Math.sqrt(r.revenue/states[0].revenue))+'" fill="'+regionColors[places.find(t=>t[0]===r.name)[1]]+'" opacity=".9" stroke="white" stroke-width="1"/></g>'}return '<svg class="map" viewBox="0 0 635 '+mapHeight+'" aria-label="Sales by state">'+g+'</svg>'}
function dashboard(rows){
 const points=timePoints(rows),top=sorted(rows,'category','units')[0];
 return '<div class="landing">'+linkpanel('Monthly sales',plotSeries(points.map(r=>({name:r.name.replace('20','’'),value:r.revenue})),compact),'sales')+'<section class="panel markpanel"><h3>Category spotlight</h3><div><strong>'+top.name+'</strong><p>'+nf.format(top.units)+' units · '+percent(top.units,sum(rows,'units'))+' of selected volume</p></div><a href="#category">Explore product categories</a></section>'+linkpanel('Sales footprint',bubbleMap(rows)+'<p class="mapcap">Bubble area represents state revenue.</p>','region')+linkpanel('Units sold by category',miniBars(rows,'category','units',5),'category')+'</div>'
}
function ring(rows,key,measure,title,colors){
 const list=sorted(rows,key,measure),total=sum(list,measure);let pos=0;
 const arcs=list.map((r,i)=>{const fraction=r[measure]/total;const arc='<circle'+clickAttr(key,r.name)+' cx="70" cy="70" r="48" fill="none" style="stroke:'+colorFor(key,r.name,colors)+'" stroke-width="19" pathLength="100" stroke-dasharray="'+(fraction*100)+' '+(100-fraction*100)+'" stroke-dashoffset="'+(-pos)+'" transform="rotate(-90 70 70)"><title>'+r.name+' · '+percent(r[measure],total)+'</title></circle>';pos+=fraction*100;return arc}).join('');
 return chart(title,'<div class="dcenter">'+svg(140,140,arcs+txt(70,72,percent(list[0][measure],total),'middle',20)+txt(70,89,list[0].name,'middle',11),title)+'</div>'+list.map((r,i)=>'<button class="legendbtn"'+buttonAttr(key,r.name)+'><i class="sw" style="background:'+colorFor(key,r.name,colors)+'"></i>'+r.name+' · '+percent(r[measure],total)+'</button>').join(''))
}
function overview(rows){return '<div class="overviewupper">'+ring(rows,'channel','units','Sales method',channelColors)+ring(rows,'gender','units','Product range',segColor)+ring(rows,'retailer','revenue','Retailer revenue',palette)+'</div><div class="overviewgrid">'+chart('Channel economics','<div class="chan">'+sorted(rows,'channel','units').map(r=>'<div><strong>'+r.name+'</strong><span class="channelmetrics"> · '+money(r.revenue)+' revenue · $'+(r.revenue/100/r.units).toFixed(2)+' per unit</span></div>').join('')+'</div>')+'<div class="photo-panel" role="img" aria-label="Adidas campaign artwork from the original overview"></div></div>'}
function quarterView(rows){
 const map=new Map();for(const r of rows){const k=r.year+' '+r.quarter;if(!map.has(k))map.set(k,{name:k,year:r.year,quarter:r.quarter,total:0,by:{}});const a=map.get(k);a.total+=r.revenue;a.by[r.category]=(a.by[r.category]||0)+r.revenue}
 const qs=[...map.values()].sort((a,b)=>a.name.localeCompare(b.name)),max=Math.max(...qs.map(q=>q.total)),step=570/qs.length;
 let g=[0,.5,1].map(t=>line(57,190-t*150,642,190-t*150,'class="axis"')+txt(50,194-t*150,compact(t*max),'end',11)).join('');
 qs.forEach((q,i)=>{let height=0;const x=66+i*step;for(const [j,c] of category.entries()){const v=q.by[c]||0,h=v/max*150;if(h)g+='<rect'+clickAttr('category',c)+' x="'+x+'" y="'+(190-height-h)+'" width="'+Math.min(55,step*.73)+'" height="'+h+'" fill="'+palette[j]+'"><title>'+q.name+' · '+c+' · '+money(v)+'</title></rect>';height+=h}g+=txt(x+Math.min(55,step*.73)/2,209,q.quarter,'middle')+txt(x+Math.min(55,step*.73)/2,224,q.year,'middle',11)});
 return '<div class="grid2">'+chart('Category revenue by quarter','<div class="quarterchart">'+svg(660,235,g,'Stacked category sales by calendar quarter')+'</div>'+legend(category.filter(x=>!F.category||F.category===x),category.filter(x=>!F.category||F.category===x).map(x=>palette[category.indexOf(x)])))+chart('Category contribution',miniBars(rows,'category','revenue',6)+'<p class="caption">Sales in USD. Select a bar to focus the quarter comparison.</p>')+'</div>'
}
function genderView(rows){
 const points=timePoints(rows),max=Math.max(...points.map(p=>p.units)),x=i=>points.length===1?350:60+i*585/(points.length-1),y=v=>173-132*v/max,coords=(key)=>points.map((p,i)=>x(i)+','+y(p[key])).join(' ');
 let axes=[0,.5,1].map(t=>line(55,y(max*t),650,y(max*t),'class="axis"')+txt(47,y(max*t)+4,nf.format(Math.round(max*t)),'end',11)).join('');points.forEach((p,i)=>{if(i%Math.max(1,Math.ceil(points.length/6))===0||i===points.length-1)axes+=txt(x(i),197,p.name.replace('20','’'),'middle',11)});
 const poly=(key,color)=>'<polygon points="'+x(0)+',173 '+coords(key)+' '+x(points.length-1)+',173" fill="'+color+'"/>';
 let combo='';const bw=Math.min(25,450/points.length);points.forEach((p,i)=>{combo+='<rect x="'+(x(i)-bw/2)+'" y="'+y(p.units)+'" width="'+bw+'" height="'+(173-y(p.units))+'" fill="#bac9dd"><title>'+p.name+' · '+nf.format(p.units)+' units</title></rect>'});combo+='<polyline fill="none" stroke="#0054ed" stroke-width="3" points="'+points.map((p,i)=>x(i)+','+(173-132*p.Women/p.units)).join(' ')+'"/>'+[0,50,100].map(t=>txt(663,177-132*t/100,t+'%','start',10)).join('');
 const shared=legend(['Men','Women'],segColor);return '<div class="genderplots">'+chart('Monthly units by product range',svg(700,209,axes+poly('units',segColor[1])+poly('Men',segColor[0]),'Stacked monthly units by product range')+shared)+chart('Volume and women’s share',svg(700,209,axes+combo,'Monthly units and percentage of women’s products')+legend(['Units · left axis','Women’s share · right axis'],['#bac9dd','#0054ed']))+'</div>'
}
function forecastPoints(rows){const history=aggregate(rows,'year').sort((a,b)=>a.name.localeCompare(b.name)).map(r=>({name:r.name,value:r.revenue,projected:false}));const last=history.at(-1);return [...history,...[1,2,3].map(i=>({name:String(Number(last.name)+i),value:last.value*(1+growth/100)**i,projected:true}))]}
function forecastView(rows){const points=forecastPoints(rows),last=points.at(-1);return '<div class="grid2">'+chart('Three-year sales outlook',plotSeries(points,compact,{forecast:true,width:600,height:237})+legend(['Simulated sales','Projected sales'],['#101722','#0054ed']))+chart('Growth assumption','<label class="forecastcontrol">Annual growth <output id="growthValue">'+growth+'%</output><input id="growth" type="range" min="-15" max="25" value="'+growth+'" aria-label="Annual growth"></label><p class="forecastnote">At this rate, the selected segment reaches <b>'+money(last.value)+'</b> in '+last.name+'.</p><p class="caption">Each projected year equals the previous year’s sales multiplied by 1 plus the annual growth rate.</p>')+'</div>'+chart('Historical monthly sales',plotSeries(timePoints(rows).map(r=>({name:r.name.replace('20','’'),value:r.revenue})),compact))}
const views={dashboard,overview,sales:salesView,quarter:quarterView,region:regionView,category:categoryView,gender:genderView,forecast:forecastView};
const breakdown={dashboard:'category',overview:'channel',sales:'season',quarter:'quarter',region:'state',category:'category',gender:'gender',forecast:'year'};
function syncFilters(){
 const options=k=>'<option value="">'+(k==='year'?years.join('–'):'All')+'</option>'+fieldOptions(k).map(x=>'<option '+(F[k]===x?'selected':'')+'>'+x+'</option>').join('');
 document.querySelector('.year select').innerHTML=options('year');
 $('filters').innerHTML=Object.entries(namedFields).filter(([k])=>k!=='year').map(([k,v])=>'<label>'+v+'<select data-field="'+k+'">'+options(k)+'</select></label>').join('')+'<button class="reset" id="reset">Reset all</button>';
 document.querySelectorAll('[data-field]').forEach(el=>el.onchange=()=>{F[el.dataset.field]=el.value;if(el.dataset.field==='region')F.state='';draw();document.querySelector('[data-field="'+el.dataset.field+'"]').focus()});
 const active=Object.entries(F).filter(([,v])=>v);$('filterToggle').textContent=active.length?'Filters ('+active.length+')':'Filters';
 $('chips').innerHTML=active.map(([k,v])=>'<button data-clear="'+k+'" aria-label="Clear '+namedFields[k]+' filter">'+namedFields[k]+' · '+v+' ×</button>').join('');
 document.querySelectorAll('[data-clear]').forEach(el=>el.onclick=()=>{F[el.dataset.clear]='';draw();$('filterToggle').focus()});
 $('reset').onclick=()=>{Object.keys(F).forEach(k=>F[k]='');draw();$('reset').focus()};
}
function finding(rows,group){
 if(!rows.length)return 'No records match these filters.';
 if(page==='forecast'){const pts=forecastPoints(rows),end=pts.at(-1),base=pts.filter(p=>!p.projected).at(-1);return 'The scenario starts from '+money(base.value)+' in '+base.name+'. At '+growth+'% annual growth, projected sales reach '+money(end.value)+' in '+end.name+'.'}
 if(page==='quarter'){const qs=new Map();rows.forEach(r=>{const k=r.year+' '+r.quarter;qs.set(k,(qs.get(k)||0)+r.revenue)});const top=[...qs].sort((a,b)=>b[1]-a[1])[0];return top[0]+' accounts for '+money(top[1])+', or '+percent(top[1],sum(rows,'revenue'))+' of the selected revenue.'}
 const metric=['category','overview','gender'].includes(page)?'units':'revenue',rank=sorted(rows,group,metric),top=rank[0],val=metric==='units'?nf.format(top.units)+' units':money(top.revenue)+' in sales';
 if(rank.length===1)return top.name+' accounts for '+val+' in the current selection.';
 return top.name+' leads with '+val+' ('+percent(top[metric],sum(rows,metric))+'). '+rank[1].name+' follows at '+(metric==='units'?nf.format(rank[1].units)+' units':money(rank[1].revenue))+'.';
}
function renderTable(rows,dim){
 let headers=[namedFields[dim]||dim,'Units sold','Sales (USD)','Revenue per unit (USD)'];
 let values=sorted(rows,dim,'revenue').map(r=>[r.name,r.units,(r.revenue/100).toFixed(2),(r.revenue/100/r.units).toFixed(2)]);
 if(page==='quarter'){
  headers=['Year','Quarter','Units sold','Sales (USD)','Revenue per unit (USD)'];
  values=years.flatMap(y=>aggregate(rows.filter(r=>r.year===y),'quarter').sort((a,b)=>a.name.localeCompare(b.name)).map(r=>[y,r.name,r.units,(r.revenue/100).toFixed(2),(r.revenue/100/r.units).toFixed(2)]));
 }
 if(page==='forecast'){headers=['Year','Series','Sales (USD)'];values=rows.length?forecastPoints(rows).map(r=>[r.name,r.projected?'Projected':'Simulated sales',(r.value/100).toFixed(2)]):[]}
 $('table').innerHTML='<div class="tablewrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+values.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><button class="reset" id="export">Download filtered CSV</button>';
 $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([[headers,...values].map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='adidas-'+page+'-simulated.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
}
function draw(){
 const rows=filtered(),units=sum(rows,'units'),revenue=sum(rows,'revenue');
 document.title=pages[page]+' · Adidas sales analysis';document.body.dataset.page=page;
 document.querySelector('nav').innerHTML=Object.keys(pages).map(p=>'<a class="sidebarlink" href="#'+p+'" '+(page===p?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[p]+'"/></svg>'+tabs[p]+'</a>').join('');
 const nav=document.querySelector('nav'),activeLink=nav.querySelector('[aria-current]');
 if(window.innerWidth<=760 && activeLink)nav.scrollLeft=activeLink.offsetLeft-10;
 $('title').textContent=pages[page];$('context').textContent='Adidas / United States';
 syncFilters();
 const styleCount=new Set(rows.map(r=>r.style)).size;
 const cards=[['Total sales',compact(revenue),'USD · '+money(revenue)],['Units sold',nf.format(units),'Across selected products'],['Revenue per unit',units?'$'+(revenue/100/units).toFixed(2):'—','Sales divided by units'],['Product styles',nf.format(styleCount),'Distinct simulated styles']];
 $('metrics').innerHTML=cards.map(([label,value,sub])=>'<div class="kpi"><small>'+label+'</small><b>'+value+'</b><span class="sub">'+sub+'</span></div>').join('');
 $('charts').innerHTML=rows.length?views[page](rows):'<div class="zero">No records match these filters. Clear a filter to continue.</div>';
 $('method').textContent=pageStory[page];$('finding').textContent=finding(rows,breakdown[page]);
 renderTable(rows,breakdown[page]);bind();presentation.apply();
 if($('growth'))$('growth').oninput=e=>{growth=Number(e.target.value);const section=$('charts');const fragment=document.createElement('div');fragment.innerHTML=forecastView(rows);section.querySelector('.panel svg').replaceWith(fragment.querySelector('.panel svg'));section.querySelector('.forecastnote').innerHTML=fragment.querySelector('.forecastnote').innerHTML;$('growthValue').value=growth+'%';$('finding').textContent=finding(rows,'year');renderTable(rows,'year');presentation.apply()};
}
function navigate(){const key=location.hash.slice(1);page=key==='channel'?'overview':Object.hasOwn(pages,key)?key:'dashboard';draw();window.scrollTo(0,0)}
$('filterToggle').onclick=()=>{const drawer=$('drawer');drawer.hidden=!drawer.hidden;$('filterToggle').setAttribute('aria-expanded',String(!drawer.hidden))};
presentation.mount(draw);
window.addEventListener('hashchange',navigate);navigate();
