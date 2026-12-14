'use strict';

// A display option for screenshots. All underlying values are already simulated.
const presentation=(()=>{
  const key='portfolio-hide-values';
  let hidden=false;
  try { hidden=sessionStorage.getItem(key)==='yes' } catch {}
  const eye='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 12c4-9 16-9 20 0-4 9-16 9-20 0Z"/><circle cx="12" cy="12" r="3"/>';
  function apply(){
    const button=document.getElementById('maskValues');
    if(!button)return;
    const details=document.querySelector('main details');
    if(details) {
      details.hidden=hidden;
      if(hidden) {
        details.open=false;
        details.querySelector('#figures,#table')?.replaceChildren();
      }
    }
    if(button.dataset.hidden!==String(hidden)) {
      button.dataset.hidden=String(hidden);
      button.innerHTML=eye+(hidden?'<path d="m3 3 18 18"/>':'')+'</svg>'+(hidden?'Show values':'Hide values');
      button.title=hidden?'Display simulated figures and allow CSV downloads':'Hide figures, chart values and CSV downloads for presentations';
    }
    if(!hidden)return;
    const extra=document.getElementById('tooltip');
    if(extra)extra.hidden=true;
    const redact=text=>text.replace(/(?:EGP\s*|USD\s*·?\s*|\$)?[-−+]?\d[\d,]*(?:\.\d+)?(?:[KkMmBb×%]|\s+(?:days?|hours?))?/g,'•••');
    for(const root of document.querySelectorAll('#metrics,#charts,#finding')){
      const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      let node;
      while((node=walker.nextNode())){
        if(!/\d/.test(node.data))continue;
        const el=node.parentElement;
        if(el.closest('label,output,h3,.caption,.chartlegend,.mixkey,.legendbtn i,.scenario p,th,button.rank span,.key-row span,.comparison button,.scenario .result span'))continue;
        if(el.closest('text')&&(/^(?:(?:Q[1-4]\s*)?20\d\d|Q[1-4]|[A-Z][a-z]{2} [’']?\d{2,4})$/.test(node.data.trim())||el.localName==='tspan'))continue;
        node.data=redact(node.data);
      }
      for(const el of root.querySelectorAll('[data-tip],[title],[aria-label]')){
        for(const attr of ['data-tip','title','aria-label']){
          const text=el.getAttribute(attr);
          if(text && /\d/.test(text) && !el.matches('input'))el.setAttribute(attr,redact(text));
        }
      }
    }
  }
  function mount(render){
    const top=document.querySelector('.top .report-tools');
    if(!top)return;
    const button=document.createElement('button');
    button.id='maskValues';
    button.type='button';
    button.onclick=()=>{
      hidden=!hidden;
      try{sessionStorage.setItem(key,hidden?'yes':'no')}catch{}
      render();
      apply();
    };
    top.append(button);
    apply();
  }
  return {mount,apply,isHidden:()=>hidden};
})();
