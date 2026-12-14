'use strict';

let activeReport;
let page;
let selection={};
let selectedRows=[];
let visibleCharts=[];
let scenarioValues=new Map();
let downloadRows=[];
const navigationIcons=['grid','donut','line','stack','map','bar','matrix','scenario'];

function buildNav() {
  $('reportPages').innerHTML=activeReport.pages.map((p,i)=>
    `<a class="sidebarlink" href="#${activeReport.id}/${p.id}" ${p===page?'aria-current="page"':''}>
       ${icon(navigationIcons[i] || p.charts[0][0])}<span>${escapeHtml(p.label)}</span></a>`).join('');
  const active=$('reportPages').querySelector('[aria-current]');
  if (window.innerWidth<=760) $('reportPages').scrollLeft=active.offsetLeft-12;
}

function matches(row,except='') {
  return Object.keys(selection).every(k=>k===except||String(row[k])===selection[k]);
}
function options(key) {
  const all=activeReport.options[key];
  const available=new Set(activeReport.rows.filter(row=>matches(row,key)).map(row=>String(row[key])));
  let placeholder='All';
  if(key==='year')placeholder=all.length===1?all[0]:all[0]+'–'+all.at(-1);
  const choices=all.map(value=>`<option value="${escapeHtml(value)}" ${selection[key]===value?'selected':''}
    ${available.has(value)?'':'disabled'}>${escapeHtml(value)}</option>`);
  return `<option value="">${escapeHtml(placeholder)}</option>`+choices.join('');
}

function filters() {
  $('year').innerHTML=options('year');
  $('year').disabled=activeReport.options.year.length===1;
  const fields=Object.entries(activeReport.dimensions).filter(([key])=>key!=='year');
  $('filters').innerHTML=fields.map(([key,label])=>
    `<label>${escapeHtml(label)}<select data-field="${key}">${options(key)}</select></label>`
  ).join('')+'<button class="reset" id="reset">Reset filters</button>';
  const current=Object.entries(selection);
  $('chips').innerHTML=current.map(([key,v])=>
    `<button data-clear="${key}" aria-label="Clear ${escapeHtml(labelFor(activeReport,key))} filter">${escapeHtml(labelFor(activeReport,key))} · ${escapeHtml(v)} ×</button>`
  ).join('');
  if(current.length>1)$('chips').insertAdjacentHTML('beforeend','<button id="clearAll">Clear all</button>');
  $('filterToggle').textContent=current.length?'Filters ('+current.length+')':'Filters';
}

function kpis() {
  $('metrics').innerHTML=page.kpis.map(key=>{
    const [label,fmt,calc,sub]=activeReport.metrics[key];
    const value=selectedRows.length?calc(selectedRows):NaN;
    const display=format(value,fmt,true);
    const full=format(value,fmt);
    const caption=full!==display && ['usd','egp'].includes(fmt)?full:sub;
    return `<section class="kpi" title="${escapeHtml(label)} · ${full}">
      <small>${escapeHtml(label)}</small><b>${display}</b><span class="sub">${escapeHtml(caption)}</span>
      </section>`;
  }).join('');
}
function formatChartNote(chart) {
  const [type,,dim,key,series]=chart.spec;
  if(type==='scenario'||zeroColumns(chart))return '';
  if(type==='stack')return 'Select a column to filter by '+labelFor(activeReport,dim).toLowerCase()+' or choose a legend item.';
  if(type==='matrix')return 'Select a cell to filter by both dimensions.';
  if(type==='table')return 'Select a row label to filter this report.';
  if(type==='bar')return activeReport.metrics[key][0]+'. Select a bar to filter.';
  if(type==='donut')return 'Share of '+activeReport.metrics[key][0].toLowerCase()+'.';
  if(type==='compare')return 'Select a column to filter the report.';
  const unit=activeReport.metrics[key][1];
  const axisLabel={egp:'EGP',usd:'USD',days:'Days',hours:'Hours'}[unit];
  return (axisLabel?axisLabel+' · ':'')+'Select a '+(type==='line'?'point':'column')+' to filter.';
}
function reportCharts() {
  visibleCharts=[];
  if (!selectedRows.length) {
    $('charts').innerHTML='<div class="zero">No records match the selected filters. Clear a filter to view results.</div>';
    return;
  }
  visibleCharts=page.charts.map(spec=>chartData(activeReport,selectedRows,spec));
  $('charts').innerHTML=visibleCharts.map((data,i)=>{
    const note=formatChartNote(data);
    return `<section class="panel viz-${data.spec[0]}"><h3>${escapeHtml(data.spec[1])}</h3>
       <div id="viz-${i}" class="visual"></div>${note?`<p class="caption">${escapeHtml(note)}</p>`:''}</section>`;
  }).join('');
  visibleCharts.forEach((chart,i)=>drawChart(chart,$('viz-'+i),i,scenarioValues));
}

function overviewText(chart, top) {
  const group=top.rows, name=top.name;
  const value=(key,rows=group)=>activeReport.metrics[key][2](rows);
  const show=(key,rows=group)=>format(value(key,rows),activeReport.metrics[key][1],true);
  const share=key=>format(ratio(value(key),value(key,selectedRows)),'pct');
  const context={
    'deci':()=>`${name} enrolled ${show('starters')} of the ${show('admitted')} students offered a place. The completion rate was ${show('completionRate')}, compared with ${show('completionRate',selectedRows)} across this selection.`,
    'triage':()=>`In the ${name} queue, ${show('review')} of ${show('volume')} messages needed review (${show('reviewRate')}). Reviewers spent ${show('hours')} on completed cases.`,
    'meriskill':()=>`${name} accounted for ${share('sales')} of revenue and ${share('orders')} of orders. Average order value was ${show('basket')}, compared with ${show('basket',selectedRows)} across the selection.`,
    'campaigns':()=>`Ads for ${name} accounted for ${share('impressions')} of impressions and ${share('clicks')} of clicks. Their click-through rate was ${show('ctr')}.`,
    'golden-tex':()=>`${name} sent ${show('repeats')} of ${show('actual')} lots back for rework (${show('rework')}). That accounts for ${share('repeats')} of repeat jobs in this selection.`,
    'hyperone':()=>`${name} earned ${show('profit')} in net profit on ${show('sales')} of sales. Its margin was ${show('revenueShare')}, compared with ${show('revenueShare',selectedRows)} across this selection.`,
    'attrition':()=>`${name} recorded ${show('exits')} departures among ${show('staff')} employees, an exit rate of ${show('rate')}. The rate across the selection was ${show('rate',selectedRows)}.`,
    'carrefour':()=>`${name} contributed ${share('gross')} of gross profit and ${share('units')} of units ordered. The current plan adds ${show('extra')} units for this category.`,
    'collections':()=>`In the ${name} zone, the team collected ${show('paid')} of ${show('orders')} orders (${show('success')}). ${show('late')} remain overdue, worth ${show('pastDue')}.`,
    'airline':()=>`${name} filled ${show('factor')} of available seats. That left ${show('empty')} seats unused across ${show('flights')} flights.`,
    'student-data':()=>`In ${name}, ${show('gradeA')} of ${show('marks')} students earned an A (${show('aShare')}). The share across this selection was ${show('aShare',selectedRows)}.`,
    'arib':()=>`For loans with a term of ${name}, ${show('defaults')} of ${show('records')} cases ended in default (${show('prevalence')}). At the 45% cutoff, the model missed ${show('missed')} and raised ${show('falseAlert')} false alerts.`,
    'clearance':()=>`${name} had ${show('late')} late releases out of ${show('shipments')} shipments (${show('rate')}). Associated charges totaled ${show('cost')}.`,
    'finance':()=>`${name} earned ${show('net')} on revenue of ${show('sales')}. Its net margin was ${show('netMargin')}, compared with ${show('netMargin',selectedRows)} for the selection.`,
    'sales':()=>`${name} accounted for ${share('units')} of units ordered and ${share('sales')} of revenue. Its average selling price was ${show('price')}.`,
    'admissions':()=>`${name} has ${show('pending')} offers awaiting a deposit. Applicants paid deposits on ${show('paid')} of ${show('offers')} offers (${show('conversion')}).`,
    'buc':()=>`${name} has ${show('current')} active students, or ${share('current')} of current enrollment in this selection. Its records also include ${show('graduates')} graduates and ${show('withdrawn')} withdrawals.`
  };
  if (!context[activeReport.id] || !top.value || chart.groups.length===1) return '';
  return context[activeReport.id]();
}

function finding() {
  const chart=visibleCharts.find(c=>c.spec[0]==='bar')||visibleCharts[0];
  if(!chart)return 'Clear a filter to compare the available records.';
  const ranked=chart.groups.slice().sort((a,b)=>b.value-a.value);
  const top=ranked[0];
  const overview=page.id==='dashboard'&&overviewText(chart,top);
  if(overview)return overview+' '+page.insight;
  const display=format(top.value,chart.metric[1]);
  const line=ranked.length>1 && top.value!==ranked.at(-1).value
    ? `${chart.metric[0]} peaked at ${display} for ${top.name}.`
    : `${chart.metric[0]} for ${top.name} is ${display}.`;
  return line+' '+page.insight;
}

function reportTable(key) {
  const metricKeys=[...new Set([...page.kpis,...page.charts.flatMap(keysFor)])];
  const labels=metricKeys.map(id=>activeReport.metrics[id][0]);
  const by=breakdown(activeReport,selectedRows,key);
  downloadRows=[[labelFor(activeReport,key),...metricKeys.map(id=>{
    const [name,fmt]=activeReport.metrics[id];
    const unit={egp:'EGP',usd:'USD',pct:'%',days:'days',hours:'hours',x:'×'}[fmt];
    return unit?name+' ('+unit+')':name;
  })]];
  const tableRows=by.map(group=>{
    const record=[group.name];
    const cells=metricKeys.map(id=>{
      const [,fmt,calc]=activeReport.metrics[id];
      const amount=calc(group.rows);
      record.push(Number.isFinite(amount)?Number((amount*(fmt==='pct'?100:1)).toFixed(4)):'');
      return `<td>${format(amount,fmt)}</td>`;
    }).join('');
    downloadRows.push(record);
    return `<tr><th scope="row">${escapeHtml(group.name)}</th>${cells}</tr>`;
  });
  const choices=Object.keys(activeReport.options).map(k=>`<option value="${k}" ${k===key?'selected':''}>${escapeHtml(labelFor(activeReport,k))}</option>`).join('');
  $('figures').innerHTML=`<div class="table-tools"><label>Group by<select id="groupField">${choices}</select></label>
    <button class="reset" id="csv" ${by.length?'':'disabled'}>Download filtered CSV</button></div>
    <div class="table-scroll"><table><thead><tr><th>${escapeHtml(labelFor(activeReport,key))}</th>
    ${labels.map(label=>`<th scope="col">${escapeHtml(label)}</th>`).join('')}</tr></thead><tbody>${tableRows.join('')}</tbody></table></div>`;
}
function exportCsv() {
  if(presentation.isHidden())return;
  const csv=downloadRows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=activeReport.id+'-'+page.id+'-simulated.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function refresh(newPage=false) {
  $('tooltip').hidden=true;
  selectedRows=activeReport.rows.filter(row=>matches(row));
  filters();
  kpis();
  reportCharts();
  $('finding').textContent=finding();
  const selectedKey=!newPage && $('groupField')?.value;
  reportTable(selectedKey||page.charts[0][2]);
  presentation.apply();
}
function route() {
  // Keep bookmarks to the previous project and its individual views working.
  if(/^#digilians(?:\/|$)/.test(location.hash)){
    history.replaceState(history.state,'',location.hash.replace(/^#digilians/,'#student-data'));
  }
  const [id,view]=location.hash.slice(1).split('/');
  if(id==='adidas') {
    location.replace('adidas/index.html#dashboard');
    return;
  }
  const report=reports.get(id);
  $('tooltip').hidden=true;
  if(!report) {
    activeReport=null;
    visibleCharts=[];
    if(id==='projects'){
      gallery();
      window.scrollTo(0,0);
    } else {
      if(!document.body.classList.contains('profile')) intro();
      showProfileSection(id);
    }
    return;
  }
  if(activeReport!==report) {
    activeReport=report;
    selection={};
    reportShell(report);
    presentation.mount(()=>refresh());
  }
  scenarioValues.clear();
  page=report.pages.find(p=>p.id===view)||report.pages[0];
  document.title=page.title+' · '+report.name+' | Ebtehal Tamer Elshahhat';
  $('title').textContent=page.title;
  $('details').open=false;
  buildNav();
  refresh(true);
  window.scrollTo(0,0);
}

function displayTip(e) {
  const el=e.target.closest('[data-tip]');
  const tip=$('tooltip');
  if(!el||presentation.isHidden()){tip.hidden=true;return}
  tip.textContent=el.dataset.tip;
  tip.hidden=false;
  const rect=el.getBoundingClientRect();
  const x=e.clientX??rect.x;
  const y=e.clientY??rect.y;
  tip.style.left=Math.max(6,Math.min(window.innerWidth-tip.offsetWidth-8,x+12))+'px';
  tip.style.top=(y>tip.offsetHeight+24?y-tip.offsetHeight-10:y+17)+'px';
}

document.addEventListener('pointermove',displayTip);
document.addEventListener('focusin',displayTip);
document.addEventListener('focusout',()=>{ $('tooltip').hidden=true });
window.addEventListener('scroll',()=>{ $('tooltip').hidden=true },{passive:true});
document.addEventListener('change',e=>{
  if (!activeReport) return;
  const element=e.target;
  const key=element.dataset.field;
  if (key) {
    if(element.value)selection[key]=element.value;
    else delete selection[key];
    refresh();
    document.querySelector(`[data-field="${key}"]`).focus({preventScroll:true});
  } else if(element.id==='groupField'){
    reportTable(element.value);
    $('groupField').focus({preventScroll:true});
  }
});
document.addEventListener('click',e=>{
  if(!activeReport)return;
  const el=e.target.closest('[data-pick],button');
  if(!el)return;
  if(el.id==='filterToggle'){
    $('drawer').hidden=!$('drawer').hidden;
    el.setAttribute('aria-expanded',String(!$('drawer').hidden));
  } else if(el.id==='reset'||el.id==='clearAll'){
    selection={};
    refresh();
    $('filterToggle').focus({preventScroll:true});
  } else if(el.dataset.clear){
    delete selection[el.dataset.clear];
    refresh();
    $('filterToggle').focus({preventScroll:true});
  } else if(el.dataset.pick) {
    const selectionFields=JSON.parse(el.dataset.pick);
    const clear=Object.entries(selectionFields).every(([key,val])=>selection[key]===val);
    if(clear) Object.keys(selectionFields).forEach(k=>delete selection[k]);
    else Object.assign(selection,selectionFields);
    refresh();
    if(!e.detail)$('filterToggle').focus({preventScroll:true});
  } else if(el.id==='csv')exportCsv();
});
document.addEventListener('keydown',e=>{
  if ((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [role="button"]')) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
  if(e.key==='Escape'&&activeReport){
    $('tooltip').hidden=true;
    $('drawer').hidden=true;
    $('filterToggle').setAttribute('aria-expanded','false');
  }
});
document.addEventListener('input',e=>{
  if (!e.target.matches('[data-scenario]'))return;
  const index=Number(e.target.dataset.scenario);
  const value=Number(e.target.value);
  scenarioValues.set(index,value);
  const config=visibleCharts[index].spec[4];
  const parent=e.target.closest('.scenario');
  parent.querySelector('output').textContent=value+config.unit;
  parent.querySelector('strong').textContent=format(config.calc(selectedRows,value),config.format,true);
  presentation.apply();
});
let width=window.innerWidth;
let resizeTimer;
window.addEventListener('resize',()=>{
  if(width===window.innerWidth)return;
  width=window.innerWidth;
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{if(activeReport){reportCharts();presentation.apply()}},120);
});
window.addEventListener('hashchange',route);
route();
