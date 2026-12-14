'use strict';

const projectOrder = ['golden-tex','hyperone','attrition','carrefour','adidas','collections','airline',
  'student-data','arib','clearance','finance','sales','admissions','buc','deci','meriskill','campaigns','triage'];

const adidasCard = {
  id:'adidas', name:'Adidas', title:'Sales analysis', industry:'Commercial analytics',
  question:'How does demand shift across seasons, states and channels?',
  pages:Array(8), mark:'AD'
};
const portfolioItems = projectOrder.map(id=>id==='adidas'?adidasCard:reports.get(id));
const projectLink = id => id==='adidas'?'adidas/index.html#dashboard':'#'+id;
const groupLabel = id => Object.keys(projectSets).find(k=>projectSets[k].includes(id));
let selectedGroup = 'All projects';

function previewData(report) {
  if(report.id==='adidas') {
    return {metric:'Units sold',values:[65480,39448,33136,27500,17513],type:'bar'};
  }
  const preview={hyperone:1,attrition:3,carrefour:2,collections:2,airline:3,clearance:1,finance:3,arib:2,sales:2,buc:1};
  const first=report.pages[0].charts[preview[report.id]??0];
  const data=chartData(report,report.rows,first);
  return {
    type:first[0],
    metric:first[1],
    values:data.groups.map(g=>g.value),
    slices:data.groups.map(g=>g.values)
  };
}
function thumbnail(report) {
  const chart=previewData(report);
  const n=chart.values.length;
  const high=Math.max(...(chart.type==='compare'?chart.slices.flat():chart.values),.0001);
  const step=212/n;
  const cells=[];
  const {ink:shades,primary}=brands[report.id];
  if(chart.type==='donut'){
    let start=0;
    const total=chart.values.reduce((s,v)=>s+v,0);
    chart.values.forEach((v,i)=>{
      const portion=v/total*100;
      cells.push(`<circle cx="62" cy="45" r="32" stroke="${shades[i]}" stroke-width="14" fill="none" pathLength="100" stroke-dasharray="${portion} ${100-portion}" stroke-dashoffset="${-start}" transform="rotate(-90 62 45)"/><rect x="125" y="${(90-16*n)/2+16*i+4}" rx="2" width="${v/high*70}" height="8" fill="${shades[i]}"/>`);
      start+=portion;
    });
    return `<svg viewBox="0 0 212 90" aria-hidden="true">${cells.join('')}</svg>`;
  }
  if (chart.type==='line') {
    const low=Math.min(...chart.values);
    const points=chart.values.map((v,i)=>[6+i*200/(n-1),73-61*(v-low)/(high-low||1)]);
    cells.push(`<polygon points="6,84 ${points.join(' ')} 206,84" fill="${shades[0]}" opacity=".15"/><polyline fill="none" stroke="${primary}" stroke-linejoin="round" stroke-width="2.8" points="${points.join(' ')}"/>`);
    for(const [x,y] of points)cells.push(`<circle cx="${x}" cy="${y}" r="3.7" fill="${primary}" stroke="white"/>`);
  } else if (chart.type==='compare'){
    chart.slices.forEach((parts,i)=>parts.forEach((v,j)=>{
      const h=75*v/high;
      cells.push(`<rect x="${(i+.12+.38*j)*step}" y="${84-h}" width="${.34*step}" height="${h}" fill="${shades[j]}"/>`);
    }));
  } else if (chart.type==='bar' && report.id!=='adidas') {
    chart.values.forEach((v,i)=>cells.push(`<rect x="2" y="${(i+.18)*86/n}" width="${v/high*199}" height="${.66*86/n}" fill="${shades[i]}" rx="2"/>`));
  } else {
    chart.values.forEach((value,i)=>{
      const parts=chart.type==='stack'?chart.slices[i]:[value];
      let y=84;
      for (const [j,num] of parts.entries()) {
        const height=Math.max(0,75*num/high);
        y-=height;
        const fill=shades[(parts.length===1?i:j)%shades.length];
        cells.push(`<rect x="${(i+.14)*step}" y="${y}" width="${step*.72}" height="${height}" fill="${fill}"/>`);
      }
    });
  }
  return `<svg viewBox="0 0 212 90" aria-hidden="true"><path d="M0 10H212M0 47H212M0 84H212" fill="none" stroke="${primary}" opacity=".13" stroke-dasharray="3 4"/>${cells.join('')}</svg>`;
}
function galleryCard(report) {
  const logo=identity(report);
  return `<a class="projectcard" style="${brandStyle(report.id)}" data-mark="${brands[report.id].mark}" data-group="${groupLabel(report.id)}" href="${projectLink(report.id)}">
    <div class="card-art"><div class="mini-rail" aria-hidden="true">${logo}</div><div class="mini-plot">${thumbnail(report)}</div></div>
    <div class="projectbody"><div class="categoryline"><span>${escapeHtml(report.industry)}</span><span>${report.pages.length} pages</span></div>
    <h2>${escapeHtml(report.name)}</h2><p>${escapeHtml(report.question)}</p></div>
  </a>`;
}
function gallery() {
  document.title='Ebtehal Tamer Elshahhat | Analytics portfolio';
  document.body.className='home';
  document.body.removeAttribute('style');
  delete document.body.dataset.mark;
  $('portfolio').innerHTML=`
    ${siteNav('projects')}
    <main class="gallery">
      <div class="opening"><div>
        <p class="eyeline">Business intelligence portfolio</p>
        <h1>Interactive dashboards</h1>
        <p>From production delays to retail margins, I use data to help teams decide where to act first.</p>
      </div><div class="signature"><b>Ebtehal Tamer Elshahhat</b><span>M.Sc. Business Analytics, USM</span><span>Cairo, Egypt</span></div></div>
      <div class="gallery-tools">
        <nav aria-label="Filter projects">${['All projects',...Object.keys(projectSets)].map(name=>
          `<button data-group="${escapeHtml(name)}" aria-pressed="${selectedGroup===name}">${escapeHtml(name)}</button>`).join('')}</nav>
        <span id="numberShown" aria-live="polite"></span>
      </div>
      <div class="gallerygrid">${portfolioItems.map(galleryCard).join('')}</div>
      <footer>These case studies use simulated data. <a href="https://github.com/Ebtehal-Tamer98/ebtehal-tamer.github.io/tree/main/PowerBI">Browse Power BI files on GitHub</a></footer>
    </main>`;
  function filterGallery(name) {
    selectedGroup=name;
    let shown=0;
    document.querySelectorAll('.gallery-tools button').forEach(button=>button.setAttribute('aria-pressed',String(name===button.dataset.group)));
    document.querySelectorAll('.projectcard').forEach(card=>{
      card.hidden=name!=='All projects' && card.dataset.group!==name;
      if(!card.hidden) shown+=1;
    });
    $('numberShown').textContent=shown+' projects';
  }
  document.querySelectorAll('.gallery-tools button').forEach(button=>button.onclick=()=>filterGallery(button.dataset.group));
  filterGallery(selectedGroup);
}

function reportShell(report) {
  document.body.className='report';
  document.body.style.cssText=brandStyle(report.id);
  document.body.dataset.mark=brands[report.id].mark;
  $('portfolio').innerHTML=`
  <div class="shell">
    <aside class="rail">
      <a class="brandmark" href="#${report.id}" aria-label="${escapeHtml(report.name)} dashboard">${identity(report)}</a>
      <div class="report-name">${escapeHtml(report.title)}</div>
      <nav id="reportPages" aria-label="Report pages"></nav>
      <div class="credit"><b>Ebtehal Tamer Elshahhat</b><span>Business intelligence portfolio</span><a href="#projects">All projects</a></div>
    </aside>
    <main>
      <header class="top"><span><a href="#about">Portfolio</a> <i>/</i> ${escapeHtml(report.name)}</span><span class="report-tools"><span class="demo">Simulated data</span></span></header>
      <div class="pagehead">
        <div><small id="context">${report.mark==="HRA"||report.mark==="COCA"?report.mark:escapeHtml(report.name)} / ${escapeHtml(report.industry)}</small><h1 id="title"></h1></div>
        <div class="toolbar"><label class="year">Period<select data-field="year" aria-label="Period" id="year"></select></label>
        <button id="filterToggle" aria-expanded="false" aria-controls="drawer">Filters</button></div>
      </div>
      <div id="drawer" hidden><div id="filters"></div></div>
      <div id="chips"></div>
      <div id="metrics"></div>
      <div id="charts"></div>
      <section class="story"><div><h2>${escapeHtml(report.question)}</h2><p>${escapeHtml(report.story)}</p></div>
      <div><h2>Reading this selection</h2><p id="finding" aria-live="polite"></p></div></section>
      <details id="details"><summary>View figures and download Power BI or CSV files</summary><div class="power-links"><a href="PowerBI/Reports/${report.id}.pbix" download>Power BI report (.pbix)</a><a href="PowerBI/Projects/${report.id}.zip" download>Editable project (.zip)</a><span>Both files include the full simulated dataset.</span></div><div id="figures"></div></details>
      <footer>All figures and downloads use simulated data created for this portfolio.</footer>
    </main>
  </div>`;
}
