'use strict';

// The catalogue is readable before the showroom script runs.
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const items = $$('.products .card').map(card => {
  const link = card.querySelector('.open-piece');
  return {
    card, link, id:link.dataset.piece,
    name:card.querySelector('.item-title').textContent.trim(),
    category:card.querySelector('.category').textContent.trim(),
    description:card.querySelector('.card-description').textContent.trim(),
    photos:[...card.querySelectorAll('img')]
  };
});
const byId = Object.fromEntries(items.map(p => [p.id,p]));
$('.piece-count').textContent=items.length;

const slides = [
  {id:'lavender', title:['Lavender','Scrunchie'], label:'Hair accessories', colour:'#bda6ef', detail:'Full ruffles in pale lavender. Ask about a matching bonnet or a different colour.'},
  {id:'veil', title:['Bridal','Veil'], label:'Bridal wear', colour:'#efbea0', detail:'Pearl strands fall from a floral comb. See the lace hem and beading in four photos.'},
  {id:'bonnet', title:['Hot pink','Bonnet'], label:'Silk bonnets', colour:'#f39abd', detail:'Silk with a gathered band, rounded ears and a matching bow. Ask about sizing.'},
  {id:'pearls', title:['Pearl','Set'], label:'Jewellery', colour:'#d8bf90', detail:'A double-strand necklace, drop earrings and bracelet. Ask about an individual piece.'}
];

const icon = name => '<svg aria-hidden="true" class="icon"><use href="#'+name+'"/></svg>';
const whatsapp = text => 'https://wa.me/18684951665?text='+encodeURIComponent('Hi Briceno’s! '+text);
const pieceLink = p => p.link.href;
const stage = $('.stage');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let active=0, playing=!reducedMotion.matches, timer, motion=[], details=false;
let saved=new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem('bricenos.saved') || '[]').filter(id=>Object.hasOwn(byId,id)));
} catch { /* Storage may be disabled. Favourites still work while browsing. */ }

// Showroom
$('.progress').innerHTML = slides.map((s,i) =>
  '<button type="button" data-slide="'+i+'" aria-label="Show '+byId[s.id].name.toLowerCase()+'"></button>').join('');

function fitTitle(){
  const width=$('h1').clientWidth;
  for (const line of $$('h1 > *')) line.style.transform='scaleX('+Math.min(1,width/line.offsetWidth)+')';
}
document.fonts?.ready.then(fitTitle);
window.addEventListener('resize', fitTitle);

function describe(){
  const s=slides[active], p=byId[s.id];
  $('.wall-copy h2').textContent=s.label;
  $('.wall-copy p').textContent=details?s.detail:p.description;
  $('.wall-copy small').textContent=details?'Made to order':'By Briceno’s';
  $$('.switch button').forEach((b,i)=>b.setAttribute('aria-pressed',i===Number(details)));
}
function paint(index,manual=false){
  const s=slides[index], p=byId[s.id];
  $('.index').textContent='#'+(index+1)+' Briceno’s collection';
  $('h1 span').textContent=s.title[0];
  $('h1 b').textContent=s.title[1];
  $('#view-piece').dataset.piece=p.id;
  $('.number b').textContent='0'+(index+1);
  describe();fitTitle();syncSaved();
  if(manual) $('#announcement').textContent=p.name+', '+(index+1)+' of '+slides.length;
}
function schedule(delay=2220){
  clearTimeout(timer);
  if(playing&&!document.hidden&&stage.getBoundingClientRect().bottom>innerHeight*.45){
    timer=setTimeout(()=>selectSlide(active+1,1,false),delay);
  }
}
function setPlaying(value){
  playing=value;
  const btn=$('#playback');
  btn.innerHTML=icon(value?'pause':'play');
  btn.title=(value?'Pause':'Play')+' slideshow';
  btn.setAttribute('aria-label',btn.title);
  schedule(1500);
}
function animate(el,frames,opts){
  const animation=el.animate(frames,opts);
  motion.push(animation);
  return animation;
}
function selectSlide(target,dir,manual=true){
  if(manual)setPlaying(false);
  if(!manual && stage.querySelector('.choices [aria-pressed=true]') && matchMedia('(hover: hover)').matches &&
      stage.querySelector('.model:hover, .actions:hover, .info:hover')){
    schedule(900);
    return;
  }
  const index=(target+slides.length)%slides.length;
  if(index===active && $('.choices [aria-pressed=true]'))return;
  for(const a of motion)a.cancel();
  motion=[];
  $$('.leaving').forEach(n=>n.remove());
  const old=$('.model'), s=slides[index];
  const start=!$('.choices [aria-pressed=true]');
  dir=dir || (index>active?1:-1);
  stage.style.setProperty('--last',slides[start?slides.length-1:active].colour);
  active=index;
  stage.style.setProperty('--accent',s.colour);
  $('.choices').style.setProperty('--choice',index);
  $$('[data-slide]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.slide)===index));
  const model=old.cloneNode(true);
  model.dataset.piece=s.id;
  model.setAttribute('aria-label','View '+byId[s.id].name.toLowerCase()+' photos');
  model.firstElementChild.src=$$('.choices img')[index].src;
  model.firstElementChild.alt=byId[s.id].name;
  old.replaceWith(model);
  if(start||reducedMotion.matches||!model.animate){
    paint(index,manual);
  }else{
    // Both designs travel on the same circle. A diagonal wipe follows the new design.
    old.classList.add('leaving');old.inert=true;old.setAttribute('aria-hidden','true');
    $('.orbit').append(old);
    const timing={duration:1060,easing:'cubic-bezier(.55,0,.23,1)',fill:'both'};
    const angle=n=>'rotate('+(dir*n)+'deg)';
    animate(old,[{transform:angle(0)},{transform:angle(99)}],timing).onfinish=()=>old.remove();
    animate(model,[{transform:angle(-94)},{transform:angle(0)}],timing);
    const full='polygon(-50% 0,150% 0,150% 100%,-50% 100%)';
    const hidden='polygon(72% 0,72% 0,36% 100%,36% 100%)';
    const wipe=animate($('.cut'),[{clipPath:full},{clipPath:hidden}],{duration:210,fill:'both'});
    animate($('.wall-copy'),[{opacity:1},{opacity:0,transform:'translateY(8px)'}],{duration:205,fill:'both'});
    animate($('.number b'),[{opacity:1},{opacity:0}],{duration:195,fill:'both'});
    wipe.onfinish=()=>{
      if(index!==active||!motion.includes(wipe))return;
      paint(index,manual);
      animate($('.cut'),[{clipPath:hidden},{clipPath:full}],{duration:370,delay:555,fill:'both',easing:'ease-out'});
      animate($('.wall-copy'),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,delay:470,fill:'both'});
      animate($('.number b'),[{opacity:0,transform:'translateY(-15%)'},{opacity:1,transform:'translateY(0)'}],{duration:400,delay:105,fill:'both'});
    };
  }
  schedule();
}
$$('[data-slide]').forEach(btn=>btn.addEventListener('click',()=>selectSlide(+btn.dataset.slide)));
$('.prev').onclick=()=>selectSlide(active-1,-1);
$('.next').onclick=()=>selectSlide(active+1,1);
$('#playback').onclick=()=>setPlaying(!playing);
$$('.switch button').forEach((b,i)=>b.onclick=()=>{setPlaying(false);details=!!i;describe()});
document.addEventListener('visibilitychange',()=>schedule());
reducedMotion.addEventListener?.('change',()=>setPlaying(false));
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  if(entries[0].intersectionRatio<.45)clearTimeout(timer);
  else schedule(1450);
},{threshold:.45}).observe(stage);
let drag;
stage.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];});
stage.addEventListener('pointercancel',()=>drag=null);
stage.addEventListener('pointerup',e=>{
  if(!drag)return;
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){
    stage.addEventListener('click',cancelClick,true);
    function cancelClick(ev){ev.preventDefault();ev.stopPropagation()}
    setTimeout(()=>stage.removeEventListener('click',cancelClick,true),280);
    const dir=dx<0?1:-1;selectSlide(active+dir,dir);
  }
});
document.addEventListener('keydown',e=>{
  if($('dialog[open]')||stage.getBoundingClientRect().bottom<innerHeight/2)return;
  if(e.key==='ArrowRight')selectSlide(active+1,1);
  if(e.key==='ArrowLeft')selectSlide(active-1,-1);
  if(e.key==='Tab')setPlaying(false);
});

// Catalogue, original photography and enquiry links
const sheets=[];
function showDialog(id){
  setPlaying(false);
  const current=$('dialog[open]');
  if(current){
    if(current.id===id)return;
    if(['search-box','favourites'].includes(current.id))sheets.push(current.id);
    current.close();
  }
  const el=document.getElementById(id);
  el.showModal();el.scrollTop=0;
}
function dismiss(dialog){
  dialog.close();
  if(sheets.length)showDialog(sheets.pop());
}
$$('dialog').forEach(dialog=>{
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss(dialog)});
  dialog.addEventListener('click',e=>{
    const box=dialog.getBoundingClientRect();
    if(e.target.closest('.close')||(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)))dismiss(dialog);
  });
});
$('#menu-box').addEventListener('click',e=>{if(e.target.closest('a'))$('#menu-box').close()});
function openPiece(id,view=0){
  const p=byId[id],photos=p.photos;
  $('#piece-type').textContent=p.category;
  $('#piece-name').textContent=p.name;
  $('#description').textContent=p.description;
  $('#piece-dialog .ask').href=whatsapp('Could I get a price and timing for the '+p.name.toLowerCase()+'? '+pieceLink(p));
  $('.save-current').dataset.save=id;
  function display(i){
    $('#full-photo').src=photos[i].src;
    $('#full-photo').alt=photos[i].alt || p.name+' by Briceno’s';
    $$('.views button').forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
  }
  $('.views').replaceChildren();
  if(photos.length>1) photos.forEach((photo,i)=>{
    const b=document.createElement('button');
    b.type='button';b.setAttribute('aria-label','View photo '+(i+1));
    const img=new Image();
    img.src=photo.src;img.alt='';
    b.append(img);b.onclick=()=>display(i);
    $('.views').append(b);
  });
  display(view);syncSaved();showDialog('piece-dialog');
  attachSwipes(photos.length,display);
}
function filterBy(name){
  let count=0;
  for(const p of items){
    p.card.hidden=name!=='All pieces' && p.category!==name;
    if(!p.card.hidden)count++;
  }
  $('#results').textContent=count+(count===1?' piece':' pieces');
  $$('.filters button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===name));
}
$$('a[href="#collection"]').forEach(a=>a.addEventListener('click',()=>filterBy('All pieces')));
$$('.filters button').forEach(b=>b.onclick=()=>filterBy(b.textContent));

function row(p,remove=false){
  const entry=document.createElement('div');
  entry.className='saved-row';
  const select=document.createElement('button');
  select.type='button';
  select.dataset.piece=p.id;
  select.append(p.card.querySelector('.window').cloneNode(true),p.name);
  entry.append(select);
  if(remove){
    const clear=document.createElement('button');
    clear.type='button';clear.className='icon-button';
    clear.dataset.remove=p.id;
    clear.setAttribute('aria-label','Remove '+p.name);
    clear.innerHTML=icon('close');
    entry.append(clear);
  }else select.insertAdjacentHTML('beforeend',icon('up-right'));
  return entry;
}
function showMatches(){
  const terms=$('#query').value.trim().toLowerCase().split(/\s+/);
  const results=items.filter(p=>terms.every(term=>(p.name+' '+p.description+' '+p.category).toLowerCase().includes(term)));
  $('.matches').replaceChildren(...results.map(p=>row(p)));
  if(!results.length)$('.matches').innerHTML='<p>No matches. Try a colour or a type of piece.</p>';
}
$('#query').oninput=showMatches;
function syncSaved(){
  const count=saved.size;
  $('.kept-count').hidden=!count;
  $('.kept-count').textContent=count;
  $('.counter').textContent=count;
  $('.counter').hidden=!count;
  $('#wall-save').dataset.save=slides[active].id;
  $$('[data-save]').forEach(button=>{
    const id=button.dataset.save, on=saved.has(id);
    if(!id)return;
    button.setAttribute('aria-pressed',on);
    button.setAttribute('aria-label',(on?'Remove from favourites, ':'Save to favourites, ')+byId[id].name);
    if(button.id==='wall-save')button.querySelector('span').textContent=on?'Saved':'Save';
    if(button.matches('.save-current'))button.innerHTML=icon('heart')+(on?'Saved to favourites':'Save to favourites');
  });
  const pieces=[...saved].map(id=>byId[id]);
  if(count)$('.saved-list').replaceChildren(...pieces.map(p=>row(p,true)));
  else $('.saved-list').innerHTML='<p>Tap the heart on a piece you love to save it here.</p>';
  $('.browse').hidden=!!count;
  $('#favourites .ask').hidden=!count;
  $('#favourites .ask').href=whatsapp('Could you tell me about pricing and timing for these pieces?\n'+pieces.map(p=>p.name+' '+pieceLink(p)).join('\n'));
}
function toggleSaved(id){
  if(saved.has(id))saved.delete(id);else saved.add(id);
  try{localStorage.setItem('bricenos.saved',JSON.stringify([...saved]))}catch{}
  syncSaved();
}
$('.browse').onclick=()=>{$('#favourites').close();$('.show-catalogue').click()};
function updateOrder(){
  const text=$('#note').value.trim();
  $('#order .ask').href=whatsapp('I’d like to discuss a custom order.\n'+$('#interest').value+(text?'\n'+text:''));
}
function startOrder(p){
  const menu=$('#interest');
  menu.querySelector('[data-item]')?.remove();
  if(p){
    const option=new Option(p.name+' (pictured)',p.name+' '+pieceLink(p),true,true);
    option.dataset.item=p.id;menu.add(option);menu.value=option.value;
  }else menu.selectedIndex=0;
  updateOrder();showDialog('order');
}
$('#interest').onchange=updateOrder;
$('#note').oninput=updateOrder;
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a.open-piece');
  if(!b)return;
  if(b.matches('a.open-piece')){
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!$('#piece-dialog').showModal)return;
    e.preventDefault();
  }
  if(b.closest('.stage')&&b.id!=='playback'&&!b.dataset.slide)setPlaying(false);
  if(b.dataset.open){
    if(b.dataset.open==='search-box'){$('#query').value='';showMatches()}
    showDialog(b.dataset.open);
  }else if(b.dataset.piece)openPiece(b.id==="view-piece"?slides[active].id:b.dataset.piece,Number(b.dataset.view||0));
  else if(b.dataset.save||b.dataset.remove)toggleSaved(b.dataset.save||b.dataset.remove);
  else if(b.matches('.saved-open'))showDialog('favourites');
  else if(b.matches('.order-open'))startOrder();
  else if(b.matches('#order-piece,#wall-chat'))startOrder(byId[slides[active].id]);
});
document.documentElement.classList.add('interactive');
filterBy('All pieces');
selectSlide(0,1,false);
setPlaying(playing);

// Visitors choose the chapter. The photo spreads do not advance on a timer.
const book=$('.gallery'), nav=$('.gallery-top');
const chapters=$$('.chapters a');
const spreads=chapters.map(a=>$(a.hash));
const destinations=['#lookbook','#collection',...chapters.map(a=>a.hash)];
function switchView(hash){
  const shop=hash==='#collection';
  book.classList.toggle('catalogue-active',shop);
  $('.look-stories').hidden=shop;
  $('.chapters').hidden=shop;
  $('#collection').hidden=!shop;
  for(const link of $$('.modes a')){
    if((link.hash==='#collection')===shop)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  updateChapter();
}
function updateChapter(){
  if($('.chapters').hidden)return;
  const line=nav.offsetHeight+Math.min(150,window.innerHeight*.2);
  let now=0;
  spreads.forEach((spread,i)=>{if(spread.getBoundingClientRect().top<=line)now=i});
  chapters.forEach((a,i)=>{
    if(i===now)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
let scrollFrame=0;
window.addEventListener('scroll',()=>{
  if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;updateChapter()});
},{passive:true});
function visit(hash,instant=false){
  switchView(hash);
  const place=hash==='#collection'?book:$(hash);
  place.scrollIntoView({block:'start',behavior:instant||reducedMotion.matches?'instant':'smooth'});
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  if(a.hash==='#home')switchView('#lookbook');
  if(!destinations.includes(a.hash))return;
  e.preventDefault();
  if(location.hash!==a.hash)history.pushState(null,'',a.hash);
  visit(a.hash);
  if(a.matches('.browse-all,.skip,.step-in,.dock a,.look-end a,.catalogue-end a,.catalogue-tools a,#menu-box a')){
    $('.modes [aria-current]').focus({preventScroll:true});
  }
});
window.addEventListener('popstate',()=>{
  if(destinations.includes(location.hash))visit(location.hash,true);
  else if(!location.hash||location.hash==='#home')switchView('#lookbook');
});
switchView(location.hash);
if(destinations.includes(location.hash)){
  visit(location.hash,true);
}
function attachSwipes(count,display){
  const viewer=$('.viewer');
  let down=null;
  viewer.ontouchstart=e=>{
    down=e.touches.length===1 && !e.target.closest('button')?e.touches[0]:null;
  };
  viewer.ontouchend=e=>{
    if(!down||count<2)return;
    const dx=e.changedTouches[0].clientX-down.clientX;
    const dy=e.changedTouches[0].clientY-down.clientY;
    down=null;
    if(Math.abs(dx)>38 && Math.abs(dx)>1.5*Math.abs(dy)){
      const current=$$('.views button').findIndex(b=>b.getAttribute('aria-pressed')==='true');
      display((current+(dx<0?1:-1)+count)%count);
    }
  };
  viewer.ontouchcancel=()=>{down=null};
}
