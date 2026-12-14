'use strict';

const profileSections = [
  ['about','About'], ['projects','Projects'], ['experience','Experience'],
  ['skills','Skills'], ['education','Education'], ['contact','Contact']
];
const profileArrow = (direction='right')=>`<svg class="profile-arrow ${direction}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>`;

function siteNav(current='about'){
  return `<nav class="sitebar" aria-label="Portfolio">
    <div class="profile-wrap">
      <a class="et-link" href="#about"><img width="39" height="39" src="et.svg" alt="">Ebtehal Tamer</a>
      <button class="profile-menu" aria-controls="profile-links" aria-expanded="false" type="button">Menu <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 6H19M1 14H19"/></svg></button>
      <div id="profile-links">${profileSections.map(([key,label])=>`<a href="#${key}" ${key===current?'aria-current="page"':''}>${label}${key==='contact'?profileArrow('diagonal'):''}</a>`).join('')}</div>
    </div>
  </nav>`;
}

function toggleProfileMenu(open){
  document.querySelector('.profile-menu')?.setAttribute('aria-expanded',String(open));
}
document.addEventListener('click',event=>{
  const menu=event.target.closest('.profile-menu');
  if(menu) toggleProfileMenu(menu.getAttribute('aria-expanded')!=='true');
  else if(document.querySelector('.profile-menu[aria-expanded="true"]'))toggleProfileMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && document.querySelector('.profile-menu[aria-expanded="true"]')){
    toggleProfileMenu(false);
    document.querySelector('.profile-menu').focus();
  }
});

// A decorative, mathematical surface, independent of any report data.
function contourSurface(){
  const points=[],nodes=[];
  const point=(u,v)=>{
    const hill=(x,y,w,d)=>Math.exp(-(((u-x)/w)**2+((v-y)/d)**2));
    const z=228*hill(.63,.24,.16,.35)+130*hill(.29,.59,.19,.33)
      +128*hill(.96,.81,.19,.38)-68*hill(.56,.83,.21,.31);
    const x=790*u-88*v+5;
    const y=261+147*v-84*u-z+16*Math.sin(8*u+2*v);
    return [x.toFixed(1),y.toFixed(1)];
  };
  for(let i=0;i<=58;i++){
    const row=[];
    for(let j=0;j<=105;j++)row.push(point(j/105,i/58));
    points.push(row);
  }
  for(const [j,i] of [[17,22],[28,30],[39,17],[50,43],[59,37],[66,13],[74,24],[85,34],[90,46],[62,53],[101,14]]){
    const [cx,cy]=points[i][j];
    nodes.push(`<circle cx="${cx}" cy="${cy}" r="12" fill="url(#dot-glow)"/><circle cx="${cx}" cy="${cy}" r="${(i%3)*.55+2}" fill="#edffcf"/>`);
  }
  return `<svg viewBox="0 0 735 465" class="contours" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="thread" x1="0%" y1="0%" x2="95%" y2="38%">
        <stop stop-color="#368e85"/><stop offset=".36" stop-color="#68daba"/><stop offset=".64" stop-color="#d1fda0"/><stop offset="1" stop-color="#4dcab3"/>
      </linearGradient>
      <radialGradient id="dot-glow"><stop stop-color="#d7ff96" stop-opacity=".85"/><stop offset="1" stop-color="#a3ffe2" stop-opacity="0"/></radialGradient>
      <pattern id="pin-grid" width="23" height="23" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#a6dbbd" opacity=".27"/></pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#pin-grid)"/>
    <g fill="none" stroke-linejoin="round" stroke-width=".85" stroke="url(#thread)">
      ${points.map((row,i)=>`<path opacity="${(.42+.48*(1-i/58)).toFixed(2)}" d="M${row.join(' ')}"/>`).join('')}
    </g>
    <g fill="none" stroke="#8cebd5" stroke-width=".56" opacity=".44">
      ${points[0].map((_,j)=>`<path d="M${points.map(row=>row[j]).join(' ')}"/>`).join('')}
    </g>${nodes.join('')}</svg>`;
}

const career = [
  ['Sep 2025 – Present','Digilians','Data Analyst & Teaching Assistant',
   'I lead an eight-person team that prepares weekly student reports for the Ministry of Communications and Information Technology. I automate ranking and certificate checks with Python, SQL, Power Query and Google Apps Script. I also mentor postgraduate business analytics students in lectures and labs with Universiti Sains Malaysia.',
   [['student-data','Student Data']]],
  ['Mar – Oct 2025','Golden Tex Wool Co.','Data Analyst',
   'I led a six-person reporting team covering production, planning, quality, shipping, customs, finance and workforce performance. I automated recurring reports with Excel macros and Power Query. When repeat work increased, I traced the issues to dyeing and spinning and reviewed corrective actions with factory management.',
   [['golden-tex','Production quality'],['clearance','Customs clearance'],['finance','Financial performance']]],
  ['Aug 2024 – Mar 2025','Badr University in Cairo','Business Intelligence Analyst',
   'I built 20 Power BI and Tableau dashboards for the Cairo and Assiut campuses. I combined SQL Server and MySQL data, validated records and scheduled refreshes so leadership could review admissions, grades, finances and staffing together.',
   [['admissions','Admissions'],['buc','Student enrollment']]],
  ['Feb 2023 – Jul 2024','Digital Egypt Builders Initiative','Data Analyst · Applied analytics program',
   'I built financial and operational scorecards in Power BI, Tableau and IBM Cognos. From October 2023 to July 2024, I worked on credit risk for ARIB. I cleaned Excel exports in Python, prepared features and tuned a LightGBM model. I compared missed defaults with false alarms to explain the trade-off to the business.',
   [['arib','ARIB credit risk']]],
  ['Sep – Oct 2023','MeriSKILL','Data Analyst Intern',
   'I used SQL and Python to compare sales across regions, customer segments and products. I built Tableau views and forecasts to show which changes came from order volume and which came from spending per order.',
   [['meriskill','Sales and customers']]],
  ['Apr – Aug 2023','Digital Egypt Cubs Initiative','Dashboard project',
   'I followed the learner journey from admission to course completion. I compared training centers and self-study activity to see where students might need support.',
   [['deci','Learning outcomes']]],
  ['2021 – 2023','Freelance work','Excel analysis, digital marketing & translation',
   'I organized and reconciled records in Excel and Google Sheets, supported digital marketing campaigns and translated client materials.',
   []]
];
const capabilities=[
  ['Business analysis','Requirements gathering, process mapping, gap analysis, standard operating procedures, root cause analysis and corrective action tracking.'],
  ['Dashboards & reporting','Power BI Desktop and Service, DAX, time intelligence, Tableau and IBM Cognos. I define KPIs, build scorecards and schedule refreshes.'],
  ['SQL & data modeling','SQL Server, MySQL, CTEs, window functions and query optimization. I build ETL pipelines, dimensional models and star schemas using tools including Microsoft Fabric.'],
  ['Automation','Excel, Power Query, Power Pivot, VBA, macros and Google Sheets. I connect workflows using APIs, Google Apps Script, Power Automate and n8n.'],
  ['Statistics & machine learning','Python, pandas, NumPy, scikit-learn, LightGBM, Matplotlib, Seaborn and Jupyter. My work includes forecasting, regression, classification, PCA and A/B testing.'],
  ['Delivery & collaboration','Team leadership, mentoring and executive reporting. I use Git, GitHub, Jira, ClickUp, Trello, Visio, Figma and PowerPoint, with foundations in Agile, Lean and Six Sigma.']
];

const training=[
  ['2026',[
    ['Business Intelligence & Data Analyst (BIDA)','Corporate Finance Institute','Feb']
  ]],
  ['2025',[
    ['Data Analyst Associate','DataCamp','Jun'],
    ['Machine Learning Specialization','DeepLearning.AI'],
    ['Data Analysis with Python','IBM'],
    ['Python for Data Science','IBM'],
    ['Power BI for Beginners','']
  ]],
  ['2024',[
    ['Data Literacy','DataCamp','Nov'],
    ['Google Data Analytics Professional Certificate','Google','May'],
    ['Data Analyst Track','DataCamp','May'],
    ['Data Analyst in Power BI','DataCamp','May']
  ]],
  ['2023',[
    ['Predictive Analytics Modeler','IBM','Oct'],
    ['Business Intelligence Analyst','IBM','Oct'],
    ['Create Digital Marketing Campaign Dashboards in Tableau','Coursera','Sep'],
    ['Business Intelligence Analyst Certificate – Explorer','IBM','Aug'],
    ['Cognos Analytics V11.1.x Reporting Essentials','IBM','Aug'],
    ['Cognos Analytics V11.1.x Modeling Essentials','IBM','Aug'],
    ['Python Essentials','Cisco Networking Academy','May'],
    ['Prepare, Clean, Transform, and Load Data Using Power BI','Coursera','Apr']
  ]],
  ['2022',[
    ['UI/UX Design Cross-Skilling','Udacity','Aug'],
    ['Google Project Management','Google','Mar']
  ]],
  ['2021',[['Digital Marketing','Udacity','Feb']]]
];

function experienceList(){
  return career.map(([period,place,role,story,links])=>`
    <article class="role-row">
      <div class="role-date">${period}</div>
      <div class="role-copy">
        <h3>${place}</h3><div class="role-title">${role}</div>
        <p>${story}</p>
        ${links.length?`<div class="related-work">${links.map(([key,label])=>`<a href="${projectLink(key)}">${label} ${profileArrow('diagonal')}</a>`).join('')}</div>`:''}
      </div>
    </article>`).join('');
}

function credentials(){
  return training.map(([year,items],i)=>`<details class="training-year" ${i<2?'open':''}>
    <summary>${year}<span aria-hidden="true"></span></summary>
    <ul>${items.map(([name,from,month])=>`<li><span>${name}</span><small>${[from,month].filter(Boolean).join(' · ')}</small></li>`).join('')}</ul>
  </details>`).join('');
}

function intro(){
  document.title='Ebtehal Tamer Elshahhat | Data & Business Intelligence Analyst';
  document.body.className='profile';
  document.body.removeAttribute('style');
  delete document.body.dataset.mark;
  selectedGroup='All projects';
  const featured=['golden-tex','adidas','student-data'].map(id=>portfolioItems.find(item=>item.id===id));
  $('portfolio').innerHTML=`
    ${siteNav()}
    <main class="profile-main">
      <section id="about" class="intro-stage" aria-labelledby="profile-name">
        <div class="profile-wrap">
          <div class="intro-copy">
            <p class="profile-label">Data &amp; Business Intelligence Analyst</p>
            <h1 id="profile-name">Ebtehal Tamer<br><em>Elshahhat</em></h1>
            <p class="bio">I’m a data analyst based in Cairo. I build dashboards that help factory teams trace production delays, retailers understand demand, and educators see where students need support.</p>
            <div class="intro-actions">
              <a class="profile-cta" href="#projects">Explore dashboards ${profileArrow()}</a>
              <a class="profile-text-link" href="#experience">My experience ${profileArrow('down')}</a>
            </div>
          </div>
          <div class="surface">${contourSurface()}</div>
        </div>
      </section>
      <section class="intro-work profile-wrap" aria-labelledby="feature-title">
        <div class="profile-heading">
          <h2 class="section-title" id="feature-title">Featured projects</h2>
          <a class="profile-text-link" href="#projects">View all ${portfolioItems.length} projects ${profileArrow()}</a>
        </div>
        <div class="gallerygrid">${featured.map(galleryCard).join('')}</div>
        <p class="data-disclosure">I’ve recreated the dashboards with simulated data to keep the original records private.</p>
      </section>
      <section id="experience" class="profile-wrap profile-section" aria-labelledby="experience-title">
        <div class="section-side">
          <h2 class="section-title" id="experience-title">Experience</h2>
          <p>My first reporting projects started in spreadsheets. Today I lead a team of analysts and teach students how to work with data.</p>
        </div>
        <div>${experienceList()}</div>
      </section>
      <div class="skills-band">
        <section id="skills" class="profile-wrap profile-section" aria-labelledby="skills-title">
          <div class="section-side"><h2 class="section-title" id="skills-title">Skills &amp; tools</h2>
            <p>My work spans manufacturing, supply chains, retail, education, workforce planning and finance.</p>
          </div>
          <div class="capabilities">${capabilities.map(([title,copy])=>`<article><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div>
        </section>
      </div>
      <section id="education" class="profile-wrap profile-section" aria-labelledby="education-title">
        <div class="section-side">
          <h2 class="section-title" id="education-title">Education</h2>
          <p>I work in Arabic, my native language, and English, which I use professionally.</p>
        </div>
        <div>
          <article class="degree">
            <div class="role-date">Mar 2023 – May 2024</div><h3>M.Sc. in Business Analytics</h3>
            <p>Universiti Sains Malaysia · School of Management</p>
            <p>Excellent · GPA 3.81/4.00</p>
          </article>
          <article class="degree">
            <div class="role-date">Sep 2016 – Aug 2020</div><h3>Bachelor of Commerce in Business Administration</h3>
            <p>Zagazig University · English Section</p><p>Very Good</p>
          </article>
        </div>
      </section>
      <section class="profile-wrap profile-section" id="certifications" aria-labelledby="certifications-title">
        <div class="section-side"><h2 class="section-title" id="certifications-title">Certifications <br>&amp; training</h2></div>
        <div class="training-list">${credentials()}</div>
      </section>
      <section id="contact" class="contact-band" aria-labelledby="contact-title">
        <div class="profile-wrap">
          <div class="contact-flex">
            <div><h2 class="section-title" id="contact-title">Get in touch</h2>
              <p>Ebtehal Tamer Elshahhat · Cairo, Egypt</p>
            </div>
            <div class="contact-list">
              <a href="mailto:ebtehaltem@gmail.com">ebtehaltem@gmail.com ${profileArrow('diagonal')}</a>
              <a href="tel:+201028800600">+20 102 880 0600 ${profileArrow('diagonal')}</a>
              <a href="https://www.linkedin.com/in/ebtehal-tamer-elshahhat-6a4766140/" rel="noopener noreferrer" target="_blank">LinkedIn ${profileArrow('diagonal')}</a>
            </div>
          </div>
          <div class="profile-foot"><a href="#projects">All projects ${profileArrow()}</a><a href="#about">Back to top ${profileArrow('up')}</a></div>
        </div>
      </section>
    </main>`;
}

function showProfileSection(id){
  if(id==='certs')id='certifications'; // Preserve the previous GitHub portfolio bookmark.
  const section=['experience','education','skills','certifications','contact'].includes(id)?id:'about';
  if(section==='about')window.scrollTo(0,0);
  else document.getElementById(section).scrollIntoView();
  highlightSection(section);
}
function highlightSection(section) {
  for(const link of document.querySelectorAll('#profile-links a')){
    if(link.hash==='#'+(section==='certifications'?'education':section))link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
let profileFrame;
window.addEventListener('scroll',()=>{
  if(!document.body.classList.contains('profile') || profileFrame)return;
  profileFrame=requestAnimationFrame(()=>{
    profileFrame=null;
    if(!document.body.classList.contains('profile'))return;
    const selected=['contact','education','skills','experience'].find(key=>{
      const rect=document.getElementById(key).getBoundingClientRect();
      return rect.top<=135 || (key==='contact' && rect.bottom<=window.innerHeight+1);
    });
    highlightSection(selected || 'about');
  });
},{passive:true});
