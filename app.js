const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const toast = $('.toast'); let toastTimer;
function say(message) { if(!toast) return; toast.textContent=message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove('show'),3000); }

// Navigation never waits for image metadata or any network request.
const menu=$('.menu-button'), nav=$('.navigation');
const covered=[$('main'),$('footer'),$('.brand'),$('.session-link'),$('.desktop-links')].filter(Boolean);
let oldOverflow='';
function closeMenu() {
  menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Open menu');
  nav.classList.remove('open'); nav.hidden=true;
  covered.forEach(el=>el.inert=false); document.body.classList.remove('menu-open'); document.body.style.overflow=oldOverflow;
}
function openMenu() {
  oldOverflow=document.body.style.overflow; nav.hidden=false; nav.classList.add('open');
  menu.setAttribute('aria-expanded','true'); menu.setAttribute('aria-label','Close menu');
  covered.forEach(el=>el.inert=true); document.body.classList.add('menu-open'); document.body.style.overflow='hidden';
  $('a',nav).focus();
}
menu.addEventListener('click',()=>menu.getAttribute('aria-expanded')==='true'?closeMenu():openMenu());
document.addEventListener('keydown',event=>{
  if(menu.getAttribute('aria-expanded')!=='true') return;
  if(event.key==='Escape') {event.preventDefault();closeMenu();menu.focus();return;}
  if(event.key==='Tab') {
    const controls=[menu,...$$('a[href],button:not([disabled])',nav)];
    const index=controls.indexOf(document.activeElement);
    if(event.shiftKey && index<=0) {event.preventDefault();controls.at(-1).focus();}
    else if(!event.shiftKey && (index===controls.length-1 || index<0)) {event.preventDefault();controls[0].focus();}
  }
});
document.addEventListener('focusin',event=>{
  if(menu.getAttribute('aria-expanded')==='true' && event.target!==menu && !nav.contains(event.target)) $('a',nav).focus();
});
matchMedia('(min-width: 1101px)').addEventListener('change',event=>{if(event.matches && menu.getAttribute('aria-expanded')==='true')closeMenu();});

// A camera click closes physical shutter curtains, then reveals the next page.
$$('.camera-cta').forEach(link=>{
  link.addEventListener('click',event=>{
    if(reduced || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); if(link.classList.contains('capturing')) return;
    link.classList.add('capturing');
    try{sessionStorage.setItem('steel-shutter-entry','1');}catch{}
    $('.shutter-transition').classList.add('is-closing');
    setTimeout(()=>location.assign(link.href),190);
  });
});
window.addEventListener('pageshow',()=>{ $$('.capturing').forEach(el=>el.classList.remove('capturing'));$('.shutter-transition')?.classList.remove('is-closing'); });

const hero=$('.hero');
if(hero && !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let queued=false;
  hero.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse' || queued) return; queued=true;
    requestAnimationFrame(()=>{const box=hero.getBoundingClientRect();$('.hero-image').style.transform=`scale(1.012) translate(${(event.clientX/box.width-.5)*5}px,${((event.clientY-box.top)/box.height-.5)*5}px)`;queued=false;});
  });
  hero.addEventListener('pointerleave',()=>$('.hero-image').style.transform='none');
}

// Rendered HTML provides a usable viewer fallback if the catalogue is unavailable.
const by=new Map();
$$('[data-photo]').forEach(button=>{
  const image=$('img',button), n=Number(button.dataset.photo);
  by.set(n,{number:n,src:button.dataset.src||image.src,thumbnail:image.currentSrc||image.src,alt:image.alt,collection:button.dataset.collection,service:button.closest('[data-group]')?.dataset.group});
});
const wall=$('.gallery-wall'); let filter='all', limit=24;
const order=wall?$$('[data-photo]',wall).map(el=>Number(el.dataset.photo)):[];
function selected() {return order.filter(n=>filter==='all'||by.get(n)?.service===filter);}
function renderWall() {
  if(!wall)return;
  let shown=0; const list=selected();
  $$('.shot',wall).forEach(el=>{const match=filter==='all'||el.dataset.group===filter;el.hidden=!match||shown>=limit;if(match)shown++;});
  $('.gallery-count').textContent=`${list.length} photograph${list.length===1?'':'s'}`;
  const momentNames={all:'All your possibilities.',weddings:'Your wedding story.',brands:'For the brand you’re building.',graduation:'You’ve earned this moment.',family:'Your favourite people.',birthdays:'Your next milestone.',portraits:'A little more you.'};
  const heading=$('.current-moment');if(heading)heading.textContent=momentNames[filter]||'Your photographs.';
  $('.more').hidden=limit>=list.length;$('.wall-end').hidden=limit<list.length;
  $$('[data-filter]').forEach(button=>{const on=button.dataset.filter===filter;button.classList.toggle('active',on);button.setAttribute('aria-pressed',on);});
}
function layout(value,update=false) {
  if(!wall)return;wall.classList.toggle('sheet',value==='sheet');
  $$('[data-layout]').forEach(button=>{const on=button.dataset.layout===value;button.classList.toggle('active',on);button.setAttribute('aria-pressed',on);});
  if(update){const url=new URL(location.href);if(value==='sheet')url.searchParams.set('view',value);else url.searchParams.delete('view');history.replaceState(null,'',url);}
}
if(wall) {
  const params=new URLSearchParams(location.search), requested=params.get('collection');
  if($$('[data-filter]').some(button=>button.dataset.filter===requested))filter=requested;
  else if([...by.values()].some(photo=>photo.collection===requested))filter=[...by.values()].find(photo=>photo.collection===requested).service;
  layout(params.get('view')==='sheet'?'sheet':'wall'); renderWall();
  $$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    filter=button.dataset.filter;limit=24;renderWall();const url=new URL(location.href);url.searchParams.delete('photo');
    if(filter==='all')url.searchParams.delete('collection');else url.searchParams.set('collection',filter);history.replaceState(null,'',url);
    const heading=$('.current-moment');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});} $('.gallery-body').scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});
  }));
  $$('[data-layout]').forEach(button=>button.addEventListener('click',()=>layout(button.dataset.layout,true)));
  $('.more').addEventListener('click',()=>{const previous=limit;limit+=24;renderWall();const newItem=$$('[data-photo]',wall).filter(el=>!el.closest('.shot').hidden)[previous];newItem?.focus({preventScroll:true});});
}

const viewer=$('.viewer'); let viewerList=[],active=0,returnFocus;
function showPhoto(){
  const photo=by.get(viewerList[active]);if(!photo)return;
  const image=$('.viewer-picture img',viewer);image.src=photo.src;image.alt=photo.alt;
  $('.viewer-count',viewer).textContent=`${active+1} / ${viewerList.length}`;
  $('.viewer-description',viewer).textContent=photo.alt;
  $('.viewer-story',viewer).href=`/stories/${photo.collection}/`;
  $('.prev',viewer).disabled=viewerList.length<2;$('.next',viewer).disabled=viewerList.length<2;
  for(const direction of [-1,1]){const adjacent=by.get(viewerList[(active+direction+viewerList.length)%viewerList.length]);if(adjacent){const preload=new Image();preload.src=adjacent.src;}}
}
function openPhoto(number,custom){
  if(!by.has(number)){say('This photograph is still loading. Please try again.');return;}
  returnFocus=document.activeElement;
  viewerList=[...new Set(custom||(wall?selected():$$('main [data-photo]').map(button=>Number(button.dataset.photo))))].filter(n=>by.has(n));
  if(!viewerList.includes(number))viewerList=[number];
  active=viewerList.indexOf(number);showPhoto();viewer.showModal();document.body.style.overflow='hidden';
}
function step(direction){if(viewerList.length<2)return;active=(active+direction+viewerList.length)%viewerList.length;showPhoto();}
document.addEventListener('click',event=>{const button=event.target.closest('[data-photo]');if(!button)return;openPhoto(Number(button.dataset.photo));});
$('.viewer-close',viewer).addEventListener('click',()=>viewer.close());
$('.prev',viewer).addEventListener('click',()=>step(-1));$('.next',viewer).addEventListener('click',()=>step(1));
viewer.addEventListener('close',()=>{document.body.style.overflow='';if(returnFocus?.isConnected)returnFocus.focus();});
viewer.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();step(-1);}if(event.key==='ArrowRight'){event.preventDefault();step(1);}});
$('.viewer-picture img',viewer).addEventListener('error',()=>say('This image could not load. Try another photograph, or reopen it.'));
let touch=null;
viewer.addEventListener('touchstart',event=>{touch=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;},{passive:true});
viewer.addEventListener('touchend',event=>{if(!touch)return;const dx=event.changedTouches[0].clientX-touch.x,dy=event.changedTouches[0].clientY-touch.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1);touch=null;},{passive:true});
viewer.addEventListener('touchcancel',()=>touch=null,{passive:true});

// The enquiry flow works independently of the image catalogue.
const form=$('#enquiry-form');
if(form){
  const select=form.elements.type,params=new URLSearchParams(location.search),wanted=params.get('service');
  if([...select.options].some(option=>option.value===wanted))select.value=wanted;
  const projectNames={'wedding-film':'a wedding film','music-video':'a music video','brand-content':'brand video content'};
  const preset=projectNames[params.get('project')];
  const studioAddress='Petals Plaza, Eleyele, Ibadan';
  function context(){
    const studio=select.value==='studio',video=select.value==='video';
    $('.enquiry-title h1').innerHTML=studio?'Plan your<br>studio session.':video?'Plan your<br>video project.':'Let’s plan<br>your shoot.';
    $('.enquiry-intro').textContent=studio?'Tell us what you want to create and when you would like to use the studio.':video?'Tell us about your production, concept and timeframe.':'Tell us what you have in mind. Review your enquiry, then continue to WhatsApp or email.';
    $('.idea-label',form).textContent=studio?'What would you like to create?':video?'Tell us about your video project':'Tell us about your shoot';
    form.elements.idea.placeholder=studio?'The content, preferred setup and how much studio time you may need.':video?'The type of film, your concept and the production you have in mind.':'The occasion, the people, the photographs you have in mind.';
    if(studio&&!form.elements.location.value)form.elements.location.value=studioAddress;
    else if(!studio&&form.elements.location.value===studioAddress)form.elements.location.value='';
    $('.enquiry-result',form).hidden=true;
  }
  context(); select.addEventListener('change',context);
  if(preset)form.elements.idea.value=`I’d like to enquire about ${preset}. `;
  form.addEventListener('input',()=>$('.enquiry-result',form).hidden=true);
  form.addEventListener('submit',event=>{
    event.preventDefault();const data=new FormData(form),type=select.selectedOptions[0].textContent;
    let message=`Hello Steel Visuals,\n\nMy name is ${String(data.get('name')).trim()}. I’d like to enquire about ${type.toLowerCase()}.\n\n${String(data.get('idea')).trim()}\n\nPreferred date: ${String(data.get('date')).trim()||'To discuss'}\nLocation: ${String(data.get('location')).trim()||'To discuss'}`;
    if(String(data.get('contact')).trim())message+=`\nAlternative contact: ${String(data.get('contact')).trim()}`;
    $('.prepared-enquiry',form).value=message;
    $('.send-whatsapp',form).href=`https://wa.me/2348139725125?text=${encodeURIComponent(message)}`;
    $('.send-email',form).href=`mailto:promisesteel1299@gmail.com?subject=${encodeURIComponent(`Enquiry: ${type}`)}&body=${encodeURIComponent(message)}`;
    $('.enquiry-result',form).hidden=false;$('.copy-enquiry',form).textContent='Copy message';$('#enquiry-result-title').focus();
  });
  $('.copy-enquiry',form).addEventListener('click',async()=>{
    const area=$('.prepared-enquiry',form);try{await navigator.clipboard.writeText(area.value);$('.copy-enquiry',form).textContent='Copied';say('Message copied');}catch{area.focus();area.select();say('Select and copy the message above');}
  });
}

// The image catalogue enhances the viewer independently of navigation and enquiries.
fetch('/assets/photographs.json').then(response=>{if(!response.ok)throw new Error('Catalogue unavailable');return response.json();}).then(rows=>{
  if(!Array.isArray(rows))throw new Error('Invalid catalogue');
  rows.filter(photo=>photo.visible!==false&&Number.isSafeInteger(photo.number)&&photo.src&&photo.collection).forEach(photo=>by.set(photo.number,photo));
  const number=Number(new URLSearchParams(location.search).get('photo'));if(number&&by.has(number)&&wall)openPhoto(number,[...by.keys()]);
}).catch(()=>{});

// Sections slide into place; their photographs have a separate, staggered rhythm.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
if(!motionPreference.matches && 'IntersectionObserver' in window){
  const sections=$$('main > section:not(.hero):not(.gallery-hero):not(.story-images)');
  sections.forEach((el,index)=>{el.classList.add('section-motion');el.dataset.slide=index%2?'right':'left';});
  const sectionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('section-entered');sectionObserver.unobserve(entry.target);}}),{threshold:.01});
  sections.forEach(el=>sectionObserver.observe(el));
  const elements=$$('.work-grid>.collection,.moment-door,.story-images>.shot,.gallery-wall>.shot,.gallery-collage>.shot,.offering-list>a,.service-detail>div,.film-services>article,.studio-facts dl>div,.about-tease>div');
  elements.forEach((el,index)=>{el.classList.add('element-motion');el.style.setProperty('--arrival-delay',`${index%3*65}ms`);});
  const elementObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('element-entered');elementObserver.unobserve(entry.target);}}),{threshold:.04});
  elements.forEach(el=>elementObserver.observe(el));
  document.documentElement.classList.add('motion-ready');
  motionPreference.addEventListener('change',event=>{if(event.matches){document.documentElement.classList.remove('motion-ready');sectionObserver.disconnect();elementObserver.disconnect();}});
}

// One photograph asks for attention, occasionally. Only visible prints participate.
if(!motionPreference.matches && 'IntersectionObserver' in window){
  const prints=$$('main .shot > button,main .collection > div,.moment-image');
  const visible=new Set();let lastActivity=0,lastPrint=null,playTimer;
  const printObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);}),{threshold:.65});
  prints.forEach(el=>printObserver.observe(el));
  const activity=()=>lastActivity=Date.now();['pointerdown','keydown','wheel','touchstart'].forEach(name=>document.addEventListener(name,activity,{passive:true}));
  function wiggle(el,reply=false){if(!el)return;el.classList.remove('print-nudge','print-reply');el.classList.add(reply?'print-reply':'print-nudge');setTimeout(()=>el.classList.remove('print-nudge','print-reply'),1100);}
  function peek(){
    if(motionPreference.matches)return;let played=false;
    if(!document.hidden && !viewer.open && menu.getAttribute('aria-expanded')!=='true' && Date.now()-lastActivity>1800){
      const candidates=[...visible].filter(el=>el!==lastPrint && !el.closest('[hidden]'));
      const chosen=candidates[Math.floor(Math.random()*candidates.length)];
      if(chosen){played=true;wiggle(chosen);lastPrint=chosen;const neighbour=candidates.find(el=>el!==chosen);if(neighbour)setTimeout(()=>wiggle(neighbour,true),380);}
    }
    playTimer=setTimeout(peek,played?14000+Math.random()*8000:2600);
  }
  playTimer=setTimeout(peek,2400);
  motionPreference.addEventListener('change',event=>{if(event.matches){clearTimeout(playTimer);printObserver.disconnect();prints.forEach(el=>el.classList.remove('print-nudge','print-reply'));}});
}
