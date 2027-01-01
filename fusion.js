// The receipt is visual only. Recipes commit inventory and rewards before playback.
(function(j){
 const {picture,create}=j.ui;
 const materials={
  '双色布':['经线','纬线'],'竹扇':['竹篾','扇柄'],'茶叶拓笺':['茶叶','宣纸','墨'],
  '春宴花糕':['桃花','杏花','梅花'],'一泥成器':['瓷土','清水']
 };
 function art(parent,name){
  const flower=blossoms.findIndex(b=>b[0]===name);
  const paths={
   扇柄:'<g transform="rotate(32 50 50)"><rect x="43" y="8" width="14" height="72" rx="6" fill="#ac6936"/><path d="M48 12V73" stroke="#edcd8c" stroke-width="3"/><path d="M42 20H58M42 25H58M42 68H58" stroke="#512c1a" stroke-width="3"/><path d="M50 80L44 97H56Z" fill="#ae432a"/></g>',
   墨:'<rect x="30" y="6" width="40" height="88" rx="6" fill="#312f29"/><rect x="35" y="12" width="30" height="76" fill="none" stroke="#dcb474"/><text x="50" y="59" font-size="25" text-anchor="middle" fill="#ebc089">墨</text>',
   清水:'<path d="M8 40Q18 84 50 81Q82 84 92 40" fill="#a9cabe" stroke="#587b75" stroke-width="3"/><ellipse cx="50" cy="40" rx="42" ry="16" fill="#80b5b4" stroke="#fcf4da" stroke-width="5"/><path d="M22 40Q46 28 66 34" fill="none" stroke="white" stroke-width="3"/>',
  };
  if(flower>=0||paths[name]){
   const item=create(parent,'div','','fusionArt');
   item.innerHTML=flower>=0?blossomArt(flower):'<svg viewBox="0 0 100 100">'+paths[name]+'</svg>';return item;
  }
  if(['经线','纬线','瓷土'].includes(name)){
   const img=create(parent,'img');img.src='assets/cutouts/'+(name==='瓷土'?'clay':'colored-thread-generated')+'.webp';
   if(name==='纬线')img.style.filter='hue-rotate(148deg)';return img;
  }
  return picture(parent,name);
 }
 let active;
 j.fuse=function(name,parts=materials[name],image='',caption='',label=name){
  active?.();
  const reduced=j.data.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modal=create(document.body,'dialog','','fusionVeil');
  modal.setAttribute('aria-label',label+'制成');
  const stage=create(modal,'div','','fusionStage');
  const subtitle=create(stage,'div','百 工 手 作','fusionKicker');
  const sun=create(stage,'div','','fusionSun');
  const ring=create(stage,'div','','fusionRing');
  const heading=create(stage,'div','','fusionHeading');
  create(heading,'span',label);create(heading,'b','成');
  const sub=create(stage,'div',caption||'手作已成','fusionSub');
  const skip=create(modal,'button','跳过','fusionSkip');skip.type='button';
  const sources=parts.map(n=>{
   const piece=create(stage,'div','','fusionPart');art(piece,n);create(piece,'span',n);return piece;
  });
  const result=create(stage,'div','','fusionPrize');
  if(image){const img=create(result,'img');img.alt=label;img.src=image;img.className='fusionWork'}
  else picture(result,name);
  let done,timer,chime;
  const finished=new Promise(resolve=>done=resolve);
  function end(){
   if(!modal.isConnected)return;
   clearTimeout(timer);clearTimeout(chime);active=null;modal.close();modal.remove();done();
  }
  active=end;skip.onclick=end;modal.oncancel=e=>{e.preventDefault();end()};
  modal.onclose=end;modal.showModal();
  const play=(el,frames,delay,duration,easing='ease-in-out')=>el.animate(frames,{delay,duration,easing,fill:'both'});
  if(reduced){
   sources.forEach(el=>el.hidden=true);skip.textContent='收下';timer=setTimeout(end,850);return finished;
  }
  const unit=stage.clientWidth/380;
  const xy=(x,y,s=1,a=0)=>'translate('+x*unit+'px,'+y*unit+'px) rotate('+a+'deg) scale('+s+')';
  // The gold traces use the same stage coordinates as the moving ingredients.
  const ink=document.createElementNS('http://www.w3.org/2000/svg','svg');
  ink.setAttribute('viewBox','-190 -190 380 380');ink.setAttribute('class','fusionTrail');
  stage.insertBefore(ink,sun);
  sources.forEach((el,i)=>{
   const side=i===0?-1:i===parts.length-1?1:0;
   const x=side*119,y=side?(parts.length===3?34:8):-82;
   const cx=side?side*85:35,cy=side?(parts.length===3?72:-78):-47;
   const frames=[
    {opacity:0,transform:xy(x,y+28,.72,side*8),offset:0},
    {opacity:1,transform:xy(x,y,1.08,side*4),offset:.22},
    {opacity:1,transform:xy(x,y,1.05,side*3),offset:.39}
   ];
   for(let m=1;m<=24;m++){
    const t=m/24,v=1-t;
    frames.push({offset:.39+.61*t,opacity:Math.min(1,v*5),
     transform:xy(x*v*v+2*cx*t*v,y*v*v+2*cy*t*v,1.05-.93*t**4,side*(3-16*Math.sin(Math.PI*t)))});
   }
   play(el,frames,0,1480,'linear');
   play(el.lastChild,[{opacity:1},{opacity:0}],545,230);
   for(const offset of [0,9]){
    const path=document.createElementNS(ink.namespaceURI,'path');
    path.setAttribute('d','M'+x+' '+y+' Q'+(cx+offset)+' '+(cy+offset*2)+' 0 0');
    path.setAttribute('fill','none');path.setAttribute('stroke',offset?'#c88930':'#e8ad43');
    path.setAttribute('stroke-width',offset?'1.4':'4');path.setAttribute('stroke-linecap','round');
    path.setAttribute('pathLength','100');path.setAttribute('stroke-dasharray','100');ink.append(path);
    play(path,[{strokeDashoffset:'100',opacity:0},{opacity:.82,offset:.25},{strokeDashoffset:'0',opacity:.7,offset:.78},{strokeDashoffset:'-100',opacity:0}],570,1110,'linear');
   }
  });
  play(sun,[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.13)',offset:.36},{opacity:.46,transform:'scale(.95)'},{opacity:0}],1000,1760);
  play(ring,[{opacity:0,transform:'scale(.12)'},{opacity:1,offset:.32},{opacity:0,transform:'scale(1.5)'}],1340,1000);
  for(let k=0;k<64;k++){
   const a=k*2.39996,r=60+(k*37%104),x=Math.cos(a)*r,y=Math.sin(a)*r*.87;
   const speck=create(stage,'i','','fusionDust');
   const size=k%6===0?8:2+k%3;
   speck.style.width=speck.style.height=size+'px';
   if(size===8)speck.style.clipPath='polygon(50% 0,62% 39%,100% 50%,62% 61%,50% 100%,38% 61%,0 50%,38% 39%)';
   const inward=k<32;
   play(speck,inward?[
    {opacity:0,transform:xy(x,y,.5)},{opacity:1,offset:.35},{opacity:0,transform:xy(0,0,1.2,90)}
   ]:[{opacity:0,transform:xy(0,0,.2)},{opacity:1,transform:xy(x*.78,y*.78,1.1,80),offset:.42},{opacity:0,transform:xy(x,y+45,.35,180)}],
   (inward?950:1520)+k%8*27,inward?550:950);
  }
  play(result,[{opacity:0,transform:'scale(.14)'},{opacity:1,transform:'scale(1.14)',offset:.61},{opacity:1,transform:'scale(.97)',offset:.85},{opacity:1,transform:'scale(1)'}],1510,670);
  play(heading,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],1980,350);
  play(heading.lastChild,[{opacity:0,transform:'rotate(-15deg) scale(2)'},{opacity:1,transform:'rotate(-8deg) scale(1)'}],2190,240);
  play(sub,[{opacity:0},{opacity:1}],2200,330);
  chime=setTimeout(()=>j.sound(735,.25),1570);
  const dest=document.querySelector('.open-ledger').getBoundingClientRect();
  const box=stage.getBoundingClientRect();
  const dx=(dest.width?dest.left+dest.width/2:innerWidth*.88)-box.left-box.width/2;
  const dy=(dest.height?dest.top+dest.height/2:innerHeight*.15)-box.top-box.height/2;
  play(result,[{transform:'scale(1)',opacity:1},{transform:xy(dx*.45/unit,dy*.55/unit-36,.69),opacity:1},{transform:xy(dx/unit,dy/unit,.12),opacity:0}],2770,520,'ease-in').effect.updateTiming({fill:'forwards'});
  for(const el of [subtitle,heading,sub])play(el,[{opacity:1},{opacity:0}],2780,330).effect.updateTiming({fill:'forwards'});
  timer=setTimeout(end,3300);
  return finished;
 };
})(journey);
