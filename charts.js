'use strict';

// The same dimension keeps its colors when rankings and filters change.
function hue(report, key, value) {
  const ink=brands[report.id].ink;
  return ink[report.options[key].indexOf(String(value)) % ink.length] || ink[0];
}

function target(key, value, tip, secondary = null) {
  const fields = {[key]: value, ...secondary};
  if (fields.period) {
    const match = fields.period.match(/^(.*) (Q[1-4])$/);
    if (match) [fields.year, fields.quarter] = match.slice(1);
    delete fields.period;
  }
  return `data-pick="${escapeHtml(JSON.stringify(fields))}" data-tip="${escapeHtml(tip)}"
          aria-label="${escapeHtml(tip)}"`;
}

function keysFor(spec) {
  return ['compare', 'table'].includes(spec[0]) ? spec.slice(3) : [spec[3]];
}

function chartData(report, rows, spec) {
  const [type, , dimension, key, series] = spec;
  const metric = report.metrics[key];
  const groups = breakdown(report, rows, dimension).map(group => {
    const value = metric[2](group.rows);
    return {...group, value};
  });
  if (type === 'bar' || type === 'donut') groups.sort((a,b) => b.value - a.value);
  const segments = ['stack','matrix'].includes(type) ? breakdown(report,rows,series).map(g=>g.name) : [];
  if (segments.length) {
    for (const group of groups) {
      const bySeries = partition(group.rows, series);
      group.values = segments.map(s => bySeries.has(s) ? metric[2](bySeries.get(s)) : null);
    }
  }
  if (type === 'compare') {
    for (const group of groups) group.values = keysFor(spec).map(k=>report.metrics[k][2](group.rows));
  }
  return {report, rows, spec, groups, segments, metric};
}

function horizontalBars({report, spec, groups, metric}) {
  const key = spec[2];
  const max = Math.max(...groups.map(g=>Math.abs(g.value)),1e-10);
  const long = groups.some(g=>g.name.length>17);
  const bars = groups.map(({name,value})=>{
    const display = format(value,metric[1],true);
    const tip = name + ' · ' + metric[0] + ' ' + format(value,metric[1]);
    const size = Math.abs(value)/max*100;
    return `<button class="rank" ${target(key,name,tip)}>
      <span>${escapeHtml(name)}</span>
      <span class="bar-space"><i style="width:${size}%;background:${hue(report,key,name)}"></i></span>
      <b>${display}</b>
    </button>`;
  }).join('');
  return `<div class="ranks ${long?'long':''}">${bars}</div>`;
}

function donut({report,spec,groups,metric}) {
  const total = sum(groups,'value');
  if (!total) return '<div class="no-chart">No volume in this selection.</div>';
  const key = spec[2];
  let start = 0;
  const slices = [];
  const legend = [];
  for (const {name,value} of groups) {
    const pct = value/total*100;
    const color = hue(report,key,name);
    const tip = name + ' · ' + format(value,metric[1]) + ' · ' + pct.toFixed(1) + '%';
    const attrs = target(key,name,tip);
    if (pct > 0) {
      slices.push(`<circle cx="90" cy="90" r="68" fill="none" stroke="${color}" stroke-width="29"
        pathLength="100" stroke-dasharray="${pct} ${Math.max(0,100-pct)}" stroke-dashoffset="${-start}"
        transform="rotate(-90 90 90)" ${attrs}/>`);
    }
    legend.push(`<button class="key-row" ${attrs}><i style="background:${color}"></i><span>${escapeHtml(name)}</span><b>${pct.toFixed(1)}%</b></button>`);
    start += pct;
  }
  return `<div class="donut-chart"><svg viewBox="0 0 180 180" aria-label="${escapeHtml(metric[0])}">
    ${slices.join('')}
    <text x="90" y="88" text-anchor="middle" font-size="17" font-weight="650">${format(total,metric[1],true)}</text>
    <text x="90" y="106" text-anchor="middle" font-size="12">Total</text>
    </svg><div>${legend.join('')}</div></div>`;
}

function cellMap({report,spec,groups,segments,metric}) {
  const [, , key, , series] = spec;
  const data = groups.flatMap(g=>g.values).filter(v=>v!==null);
  const low = Math.min(...data), high = Math.max(...data);
  const headers = segments.map(name=>`<th scope="col">${escapeHtml(name)}</th>`).join('');
  const body = groups.map(group=>{
    const cells = group.values.map((value,i)=>{
      if (value === null) return '<td>—</td>';
      const level = high===low ? 0.35 : (value-low)/(high-low);
      const style=cellColors(report.id,level);
      const title=group.name+' · '+segments[i]+' · '+format(value,metric[1]);
      return `<td><button style="${style}" ${target(key,group.name,title,{[series]:segments[i]})}>${format(value,metric[1],true)}</button></td>`;
    }).join('');
    return `<tr><th scope="row">${escapeHtml(group.name)}</th>${cells}</tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="matrix"><thead><tr><th>${escapeHtml(labelFor(report,key))}</th>${headers}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function valueTable({report,spec,groups}) {
  const keys=keysFor(spec);
  const headers=keys.map(k=>`<th scope="col">${escapeHtml(report.metrics[k][0])}</th>`).join('');
  const body=groups.map(group=>{
    const cells=keys.map(k=>{
      const [,fmt,calc]=report.metrics[k];
      const value=calc(group.rows);
      return `<td title="${format(value,fmt)}">${format(value,fmt,true)}</td>`;
    }).join('');
    return `<tr><th scope="row"><button ${target(spec[2],group.name,group.name)}>${escapeHtml(group.name)}</button></th>${cells}</tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="comparison"><thead><tr><th scope="col">${labelFor(report,spec[2])}</th>${headers}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function axisNumber(value,type) {
  if (type === 'egp') return format(value,'int',true);
  if (type === 'days'||type === 'hours') return value.toFixed(1);
  return format(value,type,true);
}

function cartesian({report,spec,groups,segments,metric},width) {
  const {ink,primary}=brands[report.id];
  const [type,,key,,series] = spec;
  const isLine = type === 'line';
  const stacked = type === 'stack';
  const compare = type === 'compare';
  const limits=groups.flatMap(g=>compare ? g.values : [g.value]);
  const maxValue = Math.max(0,...limits);
  const lower = Math.min(0,...limits);
  const upper = maxValue || (lower ? 0 : metric[1]==='pct' ? 1 : 1);
  const shortAxis = metric[1] === 'int' && upper-lower < 3;
  const count = shortAxis ? Math.max(1,Math.round(upper-lower)) : 3;
  const ticks = Array.from({length:count+1},(_,i)=>lower+(upper-lower)*i/count);
  const left = Math.max(...ticks.map(t=>axisNumber(t,metric[1]).length))*7.4+13;
  const labelChars = Math.max(...groups.map(g=>g.name.length));
  const words = key === 'period' ? 5 : labelChars;
  const longLabel = words>12;
  const stride = isLine && groups.length>12 ? Math.ceil(groups.length/9) : 1;
  const minStep = key==='period' ? 35 : Math.max(39,Math.min(112,words*6.7+14))/stride;
  const w = Math.max(width,Math.ceil(groups.length*minStep+left+12),284);
  const step=(w-left-10)/groups.length;
  const h=Math.min(210,Math.max(155,Math.round(width*.32)));
  const base=h+10;
  const x=i=>left+(i+.5)*step;
  const y=v=>base-(v-lower)/(upper-lower)*h;
  const marks=[];
  let footer=key==='period'||longLabel?49:36;
  for(const tick of ticks) {
    const pos=y(tick);
    marks.push(`<line x1="${left}" x2="${w-6}" y1="${pos}" y2="${pos}" class="axis"/>
      <text x="${left-7}" y="${pos+4}" text-anchor="end">${axisNumber(tick,metric[1])}</text>`);
  }
  if (isLine&&groups.length>1) {
    const coords=groups.map((g,i)=>x(i)+','+y(g.value)).join(' ');
    marks.push(`<polygon fill="${ink[0]}" opacity=".12" points="${x(0)},${y(0)} ${coords} ${x(groups.length-1)},${y(0)}"/>
      <polyline fill="none" stroke="${primary}" stroke-width="2.8" stroke-linejoin="round" points="${coords}"/>`);
  }
  groups.forEach((group,i)=>{
    const center=x(i);
    const name=group.name;
    if(i%stride===0) {
      let labels=[name];
      if(key==='period') labels=name.split(' ').reverse();
      else if(longLabel) {
        const split=name.lastIndexOf(' ',13);
        if(split>0) labels=[name.slice(0,split),name.slice(split+1)];
      }
      const lines=labels.map((v,lineIndex)=>`<tspan x="${center}" dy="${lineIndex?15:0}">${escapeHtml(v.length>15?v.slice(0,14)+'…':v)}</tspan>`).join('');
      marks.push(`<text y="${base+21}" text-anchor="middle"><title>${escapeHtml(name)}</title>${lines}</text>`);
    }
    if (isLine) {
      const tip = name+' · '+format(group.value,metric[1]);
      marks.push(`<g tabindex="0" role="button" ${target(key,name,tip)}><circle cx="${center}" cy="${y(group.value)}" r="5" fill="${primary}" stroke="white" stroke-width="1.5"/><circle cx="${center}" cy="${y(group.value)}" r="10" fill="transparent"/></g>`);
      return;
    }
    const barWidth=Math.min(step*.72,95);
    const values=group.values||[group.value];
    let offset=0;
    values.forEach((amount,j)=>{
      if(amount===null) return;
      const m=compare?report.metrics[spec[j+3]]:metric;
      const color=stacked?hue(report,series,segments[j]):ink[j];
      const title=[name,stacked?segments[j]:m[0],format(amount,m[1])].join(' · ');
      const attrs=target(key,name,title);
      const length=compare?barWidth/2:barWidth;
      const start=center-barWidth/2+(compare?j*length:0);
      const y1=y(offset),y2=y(offset+amount);
      if(amount!==0) marks.push(`<rect tabindex="0" role="button" ${attrs} x="${start}" y="${Math.min(y1,y2)}"
        width="${Math.max(1,length-(compare?2:0))}" height="${Math.abs(y2-y1)}" fill="${color}"/>`);
      if(stacked)offset+=amount;
    });
  });
  const legend=stacked?segments.map(v=>`<button ${target(series,v,v)}><i style="background:${hue(report,series,v)}"></i>${escapeHtml(v)}</button>`)
      : compare ? keysFor(spec).map((k,i)=>`<span><i style="background:${ink[i]}"></i>${escapeHtml(report.metrics[k][0])}</span>`):[];
  return `<div class="plot-scroll"><svg viewBox="0 0 ${w} ${base+footer}" style="min-width:${w}px" aria-label="${escapeHtml(spec[1])}">${marks.join('')}</svg></div>
    <div class="chartlegend">${legend.join('')}</div>`;
}

function scenario({rows,spec},setting,index) {
  const cfg=spec[4];
  const value=setting??cfg.initial;
  return `<div class="scenario">
    <label for="range-${index}">${cfg.label} <output>${value}${cfg.unit}</output></label>
    <input type="range" data-scenario="${index}" id="range-${index}" min="${cfg.min}" max="${cfg.max}" step="${cfg.step}" value="${value}">
    <div class="result"><span>${cfg.result}</span><strong>${format(cfg.calc(rows,value),cfg.format,true)}</strong></div>
    <p>${escapeHtml(cfg.note)}</p></div>`;
}

function zeroColumns(chart) {
  const type=chart.spec[0];
  return ['stack','column','compare'].includes(type) && chart.groups.every(
    group=>type==='compare' ? group.values.every(v=>v===0) : group.value===0
  );
}

function drawChart(chart,node,index,settings) {
  const type=chart.spec[0];
  const renderer={bar:horizontalBars,donut,matrix:cellMap,table:valueTable};
  if (zeroColumns(chart)) node.innerHTML='<div class="no-chart">All values are zero for this selection. Clear a filter to compare more records.</div>';
  else if (type==='scenario') node.innerHTML=scenario(chart,settings.get(index),index);
  else if (renderer[type]) node.innerHTML=renderer[type](chart);
  else node.innerHTML=cartesian(chart,Math.floor(node.clientWidth));
}
