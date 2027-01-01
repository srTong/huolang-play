// A rotating profile is stored as radii from lip to foot, in workshop coordinates.
function createPottery(){
 let renderer,levels=new Float32Array(33*64);
 const forms=[
  ['青白瓷盏',104,[112,108,99,88,73,52,34,34]],
  ['莲瓣碗',137,[113,111,105,97,85,64,36,37]],
  ['玉壶春瓶',222,[42,25,25,33,56,76,74,54,38,40]],
  ['梅瓶',220,[27,21,58,77,76,65,50,40,36,39]],
  ['葫芦瓶',230,[22,19,44,49,39,28,56,77,75,58,35]]
 ];
 const patterns=['莲瓣','缠枝','水波','祥云','折枝梅'];
 const glazes=['影青','月白','天青','粉青','乳白','胭脂红'],colors=['#b8d5cf','#e2ece8','#9fbdb5','#a8c6af','#f1ebdd','#b44859'];
 const names=['备料','揉泥','拉坯','刻花','施釉','烧窑','赏器','入藏','取器','瓶花','赴宴','摆设'];
 const s=saved?.pottery||{step:0,materials:[],collection:[],branches:[]};
 const tab=chapterTabs[4];
 const heading=document.querySelector('.collection-heading');
 const info=['瓷土','清水'].map((name,i)=>{
  const b=action(rooms.porcelain.layer,name,()=>{
   if(suppressClick||s.materials.includes(name))return;
   s.materials.push(name);refreshTasks();if(s.materials.length===2)open();
  });
  b.style.cssText='position:absolute;pointer-events:auto;transform:translate(-50%,-50%);box-shadow:0 0 0 3px #e3bb6c88;font-size:17px;left:'+(i?82:29)+'%;top:'+(i?75:86)+'%';
  return b;
 });

 const table=rooms.springBanquet.layer;
 const pieces=new Map();
 const ready=()=>s.step===11;
 const atBanquet=()=>currentRoom==='springBanquet'&&roomView==='main';
 const currentPiece=()=>s.collection.at(-1);
 function position(b,item){
  b.style.left=item.place[0]*100+'%';b.style.top=item.place[1]*100+'%';
  b.style.zIndex=String(Math.round(item.place[1]*100));
 }
 function moveTo(item,x,y){
  const r=table.getBoundingClientRect();
  item.place=[clamp((x-r.left)/r.width,.04,.96),clamp((y-r.top)/r.height,.17,.98)];
  position(pieces.get(item.id),item);
 }
 function showPiece(item){
  if(!item.place)return;
  let b=pieces.get(item.id);
  if(!b){
   b=action(table,'',()=>{});
   b.className='banquet-vessel';
   b.style.cssText='position:absolute;transform:translate(-50%,-82%);width:6.5%;aspect-ratio:1;padding:0;background:none;border:0;touch-action:none;pointer-events:auto;cursor:grab;filter:drop-shadow(1px 3px 2px #39201155)';
   b.setAttribute('aria-label','拖动摆放'+item.name);
   const img=new Image();img.src=item.image;img.draggable=false;img.style.cssText='width:100%;display:block;pointer-events:none';b.append(img);
   let grab;
   b.onpointerdown=e=>{
    e.stopPropagation();stopInertia();suppressClick=false;
    const r=table.getBoundingClientRect();
    grab=[r.left+r.width*item.place[0]-e.clientX,r.top+r.height*item.place[1]-e.clientY];
    b.setPointerCapture(e.pointerId);
   };
   b.onpointermove=e=>{if(grab&&b.hasPointerCapture(e.pointerId))moveTo(item,e.clientX+grab[0],e.clientY+grab[1])};
   b.onlostpointercapture=()=>{grab=null;saveProgress()};
   b.onclick=e=>{e.stopPropagation();if(e.detail===0)launch(item)};
   pieces.set(item.id,b);
  }
  position(b,item);
  b.style.filter=ready()&&item===currentPiece()?'drop-shadow(0 0 4px #ffe1a3) drop-shadow(1px 3px 2px #39201166)':'drop-shadow(1px 3px 2px #39201155)';
 }
 function startPlacement(){
  const item=currentPiece();
  item.status='待摆放';item.branches=structuredClone(s.branches);
  if(s.form>=2)item.image=snapshot(item);
  item.place=[.7,.56];
  advance(11);
  if(dialog.open)dialog.close();
  if(orderDialog.open)orderDialog.close();
  if(atBanquet()){
   const r=scene.getBoundingClientRect();moveTo(item,r.left+r.width*.5,r.top+r.height*.6);saveProgress();
  }
 }
 scene.addEventListener('click',e=>{
  if(!ready()||!atBanquet()||e.target.closest('button,.collection-panel,.dispatch,dialog'))return;
  moveTo(currentPiece(),e.clientX,e.clientY);saveProgress();
 });
 const confirmPlace=action(document.querySelector('.collection-panel'),'确定摆放',()=>{
  currentPiece().status='春宴陈设';delivered.add('一泥成器');advance(10);open();
 });
 confirmPlace.style.cssText='background:#305b50;color:#fff6dc;border:3px double #cdb477;font-size:17px';
 if(s.display){
  const old=s.collection.find(item=>item.id===s.display.id);
  if(old&&!old.place)old.place=[.72,.54];
  delete s.display;
 }
 if(s.step===9&&s.form<2){s.step=8;s.branches=[]}
 const dialog=document.createElement('dialog');
 dialog.className='ceramic';
 document.body.append(dialog);
 dialog.innerHTML=`<style>
 .ceramic,.ceramic *,.long-order,.long-order *,.collection-panel,.collection-panel *{font-family:'Scene Handwriting','Scene Full',cursive!important}
 .ceramic{width:min(95vw,480px);height:min(92dvh,740px);max-height:96dvh;max-width:98vw;margin:auto;padding:0;border:5px double #997346;color:#503421;background:#f8edd7 url('assets/antique-paper-texture.svg');font:18px 'Scene Handwriting',serif}
 .ceramic::backdrop{background:#20181199}
 .ceramic article{height:100%;min-height:435px;padding:12px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;box-shadow:inset 0 0 50px #77451622}
 .ceramic header{width:100%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #b69a70;padding-bottom:7px}
 .ceramic small{color:#8e422f;font-size:16px}
 .ceramic strong{font-weight:400;letter-spacing:3px;font-size:24px}
 .ceramic canvas{min-height:0;flex:1;width:100%;object-fit:contain;touch-action:none;cursor:grab}
 .ceramic p{margin:0;line-height:1.45;font-size:17px}
 .ceramic footer{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
 .ceramic button{font:inherit;font-size:16px;padding:8px 10px;color:#604126;border:1px solid #b39668;border-radius:4px;background:#fff6df;cursor:pointer}
 .ceramic .go{background:#305b50;color:#fff6dc;border:3px double #cdb477}
 .ceramic button:disabled{opacity:.44;cursor:default}
 .ceramic i{display:inline-block;vertical-align:middle;width:15px;height:15px;border-radius:50%;border:1px solid #917953;margin-right:3px}
 .ceramic meter{width:76%;height:12px}
 </style><article><header><small>青白瓷坊</small><strong></strong><button>收起</button></header><p></p><canvas width="760" height="760"></canvas><small></small><meter min="0" max="100"></meter><footer></footer></article>`;
 const $=q=>dialog.querySelector(q),cv=$('canvas');
 let c=cv.getContext('2d');
 c.scale(2,2);
 const imgs=blossoms.map((_,i)=>{const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(blossomArt(i).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" '));return img});
 let hand=null,phase=0,previous=0,frame,rotation=1,opening=0,review=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const pieceName=item=>glazes[item.glaze]+'釉·'+forms[item.form][0];
 for(const item of s.collection){
  if(forms[item.form]&&item.name===glazes[item.glaze]+forms[item.form][0])item.name=pieceName(item);
 }
 const title=()=>forms[s.form]?.[0]||'一泥成器';
 const arranging=()=>s.step===9||ready();
 const desc=()=>['从左侧竹筐取瓷土，到右侧陶轮旁舀清水。','按揉泥团，使瓷土与清水相融。','照虚线塑形。横拖收放，竖拖升降，按住轮沿减速。','选纹样，在坯身横向划刻，让纹样绕器一周。','按住落刷，随陶轮转动，缓缓上下移刷。','添柴升温，火候保持在青色区间内四秒。','左右滑动赏器，挑选这件瓷器的去处。','成器已入库，去仓储取器。',s.form<2?'盏碗已成，带去春宴摆上席吧。':'陆师傅托你带上这件瓷器，赴春宴插花。','从庭中折枝，选花后拖动花枝安排高低与疏密。','瓷器已陈设，春宴开席。','轻点庭院选位置，也可直接拖动器物。'][s.step];
 function open(){
  stopInertia();viewed='pottery';renderBill();if(!orderDialog.open)orderDialog.showModal();orderDialog.scrollTop=0;
 }
 function showStep(element,text){
  element.textContent=text;
 }
 function refresh(stock){
  info.forEach((b,i)=>b.hidden=s.step!==0||s.materials.includes(['瓷土','清水'][i]));
  for(const item of s.collection)showPiece(item);
  confirmPlace.hidden=!ready()||!atBanquet();
  if(!confirmPlace.hidden){
   heading.textContent='轻点庭院或拖动器物，选好位置后确认';
  }
  for(const item of s.collection){
   const row=node('li',''),img=new Image();img.src=item.image;
   row.append(img,item.name,node('small',item.status));stock.append(row);
  }
 }
 async function travel(room,view='main'){
  orderDialog.close();
  if(currentRoom!==room){
   if(currentRoom!=='street')await returnToStreet();
   await enterRoom(room);
  }
  if(currentRoom!==room)return;
  if(roomView!==view)await changeRoomView(view);
  open();
 }
 function bill(){
  for(const t of orderTabs.children)t.setAttribute('aria-pressed',String(t===tab));
  const heading=node('h3','');
  heading.textContent='一泥成器';
  orderBody.replaceChildren(heading);
  const add=(label,fn)=>action(orderBody,label,fn);
  orderBody.append(node('p',s.step===0?'陆师傅：「明日春宴，席上还缺件青白瓷。你来挑个样，亲手做一件如何？」':title()+' · '+(s.step>=4?patterns[s.pattern]+'纹 · '+glazes[s.glaze]+'釉':'陆师傅的春宴委托')));
  orderBody.append(node('p',desc()));
  const room=s.step>=9?'springBanquet':'porcelain';
  const view=(s.step===5||s.step===6)?'kiln':s.step===7?'storage':'main';
  if(s.step===10){
   add('再制一件',reset);
   add('赏器',()=>launch(currentPiece()));
  }else if(s.step===8){
   add('带往春宴',async()=>{
    if(s.form>=2)advance(9);
    await travel('springBanquet');
    if(s.form<2&&atBanquet())startPlacement();
   });
  }else if(currentRoom!==room||roomView!==view){
   add('前往'+({kiln:'烧窑',storage:'瓷器仓储'}[view]||rooms[room].name),()=>travel(room,view));
  }else if(ready()){add('回庭中摆放',()=>orderDialog.close())
  }else if(s.step===0){
   const materials=node('p','');
   showStep(materials,'已取 · '+(s.materials.join('、')||'尚未备料'));
   orderBody.append(materials);
   if(s.materials.length<2){
    const prepare=add('回铺面备料',()=>orderDialog.close());
    showStep(prepare,prepare.textContent);
   }
   else forms.forEach(([name],i)=>add(name+' '+ '★'.repeat(i+1),()=>{
    Object.assign(s,{form:i,height:158,radii:Array(33).fill(63),knead:0,pattern:0,carve:0,glaze:0,paint:null,coat:Array(33).fill(false),heat:0,hold:0,hot:0,lit:false,branches:[]});advance(1);launch();
   }));
  }else if(s.step===7)add('取出'+title(),()=>{s.collection.at(-1).status='已取器';advance(8)});
  else if(arranging()&&!flowers.size)add('回庭中采花',()=>orderDialog.close());
  else{
   add('继续'+names[s.step],()=>launch());
   if(arranging())add('再采花枝',()=>orderDialog.close());
  }
  if(s.collection.length){
   orderBody.append(node('h4','瓷器藏录'));
   s.collection.slice().reverse().forEach(item=>{
    const b=add(item.name+' · '+item.status,()=>launch(item));
    const img=new Image();img.src=item.image;img.style.cssText='width:54px;vertical-align:middle';b.prepend(img);
   });
  }
 }
 function reset(){s.step=0;s.materials=[];s.branches=[];refreshTasks()}
 function advance(n){s.step=n;refreshTasks()}
 function launch(item=null){
  if(!tools.src || (tools.complete && !tools.naturalWidth)) tools.src='assets/porcelain-tools.png';
  review=item;
  if(renderer===undefined){
   try{renderer=makePorcelainRenderer()}catch(err){console.warn('三维制瓷不可用',err);renderer=null}
  }
  if(!item)loadGlaze();orderDialog.close();dialog.showModal();previous=performance.now();controls();frame=requestAnimationFrame(tick);
 }
 $('header button').onclick=()=>dialog.close();
 let finishAnimation;
 dialog.onclose=async()=>{cancelAnimationFrame(frame);hand=null;rotation=1;opening=0;review=null;refreshTasks();if(finishAnimation){await finishAnimation;finishAnimation=null}if(!ready()||!atBanquet())open()};
 function next(n){hand=null;advance(n);controls()}
 function finish(status){
  const item=structuredClone({...s,paint:undefined,collection:undefined,display:undefined});
  Object.assign(item,{id:String(Date.now()),name:pieceName(s),status,image:snapshot(item)});
  s.collection.push(item);
  finishAnimation=journey.fuse('一泥成器',undefined,item.image,patterns[item.pattern]+'纹',item.name);
  if(status==='已交付'){delivered.add('一泥成器');reset()}
  else advance(status==='入库'?7:8);
  dialog.close();
 }
 function controls(){
  const box=$('footer');box.replaceChildren();
  const btn=(name,fn,primary=false)=>{const b=action(box,name,fn);b.className=primary?'go':'';return b};
  $('strong').textContent=review?review.name:names[s.step]+' · '+title();
  $('p').textContent=review?'左右滑动，转动赏器。':desc();
  $('meter').hidden=!!review||s.step===6||s.step===9;
  if(review)return;
  switch(s.step){
   case 1:btn('上轮拉坯',()=>next(2),true);break;
   case 2:
    btn('重塑',()=>{s.height=158;s.radii.fill(63)});
    btn('修足定形',()=>next(3),true);break;
   case 3:case 4:{
    const carving=s.step===3;
    (carving?patterns:journey.data.owned.includes('胭脂红釉')?glazes:glazes.slice(0,5)).forEach((name,i)=>{
     const key=carving?'pattern':'glaze';
     const b=btn(name,()=>{if(s[key]===i)return;s[key]=i;if(carving)s.carve=0;else {s.coat.fill(false);s.paint.fill(0);levels.fill(0)}controls()},s[key]===i);
     if(!carving)b.innerHTML='<i style="background:'+colors[i]+'"></i>'+name;
    });
    if(carving)btn('开始施釉',()=>next(4),true);
    else btn('送往烧窑',()=>{advance(5);dialog.close()},true);
    break;
   }
   case 5:
    btn(s.lit?'添柴':'点火',()=>{if(!s.lit)strikeTime=performance.now();s.heat=Math.min(100,s.heat+17);s.lit=true;controls()});
    btn('收火',()=>s.heat=Math.max(0,s.heat-13));
    btn('停火开窑',()=>{s.lit=false;opening=1;next(6)},true);break;
   case 6:
    btn('交付货单',()=>finish('已交付'));btn('收入仓储',()=>finish('入库'));btn('送往春宴',()=>finish('随身'),true);break;
   case 9:
    blossoms.forEach(([name],i)=>{if(flowers.has(name))btn(name,()=>{
     if(s.branches.length>=5)return;
     const j=s.branches.length;s.branches.push({i,x:[0,-78,76,-42,44][j],y:[-105,-66,-72,-127,-115][j]});
    })});
    btn('撤一枝',()=>s.branches.pop());
    btn('摆上春宴',startPlacement,true);break;
  }
  progress();
 }
 function target(i){
  const a=forms[s.form][2],t=i/32*(a.length-1),j=Math.floor(t);
  return a[j]+((a[j+1]??a[j])-a[j])*(t-j);
 }
 function fit(){
  const e=s.radii.reduce((sum,r,i)=>sum+Math.abs(r-target(i)),0)/33;
  return Math.round(clamp(100-e*1.65-Math.abs(s.height-forms[s.form][1])*.55,0,100));
 }
 function progress(){
  const label=$('article > small');
  if(review){label.textContent=patterns[review.pattern]+'纹 · '+review.status;return}
  const threshold=73+s.form*2;
  const coverage=Math.floor(100*levels.reduce((a,b)=>a+Math.min(1,b*1.6),0)/levels.length);
  const val=[0,s.knead*100/6,fit(),s.carve*100,coverage,s.hold*25,100,0,0,s.branches.length*100][s.step];
  $('meter').value=val;
  label.textContent=({1:'揉泥 '+s.knead+' / 6',2:'合样 '+fit()+'% · 达到 '+threshold+'% 可定形',3:'刻纹 '+Math.round(val)+'%',4:'着釉 '+coverage+'% · '+(coverage>=96?'可入窑':'达到 96% 可入窑'),5:'火候 '+Math.round(s.heat)+' · 宜在 55 至 82 · '+s.hold.toFixed(1)+' 秒',6:glazes[s.glaze]+'釉 · '+(s.hot>1?'窑变暖色':'莹润如玉'),9:'已插 '+s.branches.length+' / 5 枝'})[s.step];
  $('footer').lastElementChild.disabled=val<(s.step===2?threshold:s.step===4?96:100)||opening>0;
 }
 function point(e){
  const r=cv.getBoundingClientRect(),scale=380/Math.min(r.width,r.height);
  const x=(e.clientX-r.left-r.width/2)*scale;
  const y=(e.clientY-r.top-r.height/2)*scale+190;
  if(!review&&s.step>=2&&s.step<=4){
   const zoom=geometry(s).scale;
   return [x/zoom,302+(y-302)/zoom];
  }
  return [x,y];
 }
 function geometry(o){
  const flowersOn=o.branches.length||(!review&&s.step===9);
  const scale=flowersOn ? .76 : o.form<2 ? .85 : 1;
  return {scale,top:flowersOn?175:302-o.height*scale};
 }
 function work(x,y,dx,dy){
  if(review||s.step===6){phase+=dx*.018;return}
  if(s.step===9&&hand.branch){
   hand.branch.x=clamp(x,-128,128);hand.branch.y=clamp(y-175,-136,-30);return;
  }
  const t=(y-302+s.height)*32/s.height;
  if(s.step===2){
   if(hand.wheel){rotation=clamp(.16+Math.abs(dx)*.06,.16,2);return}
   if(!hand.axis && Math.hypot(x-hand.startX,y-hand.startY)>2)
    hand.axis=Math.abs(y-hand.startY)>Math.abs(x-hand.startX)?'height':'radius';
   if(hand.axis==='height'){
    const old=s.height;s.height=clamp(hand.height+hand.startY-y,85,245);
    s.radii=s.radii.map(r=>clamp(r*Math.pow(old/s.height,.14),15,128));
   }else if(hand.axis==='radius'){
    const change=(x-hand.startX)*hand.side;
    s.radii=hand.profile.map((r,i)=>clamp(r+change*Math.exp(-((i-hand.row)**2)/26),15,128));
    s.height=clamp(hand.height-change*.11,85,245);
   }
  }else if(t>=-2&&t<=34&&Math.abs(x)<s.radii[clamp(Math.round(t),0,32)]+24){
   if(s.step===3){
    s.carve=Math.min(1,s.carve+Math.abs(dx)/245);
    phase=-s.carve*Math.PI*2;
   }
  }
 }
 // Store coverage in material coordinates. A stationary brush traces a ring only as the wheel turns.
 const cols=64;
 function loadGlaze(){
  if(s.paint?.length!==33*cols)s.paint=Array.from({length:33*cols},(_,i)=>s.coat[i>>6]?255:0);
  levels=Float32Array.from(s.paint,v=>v/255);
 }
 function brushContact(x,y){
  const h=s.height;
  let row=(y-302+h)*32/h;
  for(let k=0;k<3;k++){
   const radius=s.radii[clamp(Math.round(row),0,32)];
   row=(y-302+h-.148*Math.sqrt(Math.max(0,radius*radius-x*x)))*32/(h*.989);
  }
  const r=s.radii[clamp(Math.round(row),0,32)];
  if(row< -3||row>35||Math.abs(x)>r+5)return null;
  return {row,angle:Math.asin(clamp(x/r,-.995,.995)),r};
 }
 function dab(x,y,turn){
  const hit=brushContact(x,y);
  if(!hit)return;
  const center=(hit.angle-turn)*cols/(2*Math.PI);
  const width=clamp(19*cols/(Math.PI*2*hit.r),3.3,10);
  const height=clamp(32*23/s.height,3.8,7);
  for(let j=0;j<33;j++){
   const dy=(j-hit.row)/height;
   if(Math.abs(dy)>1)continue;
   for(let k=Math.floor(center-width);k<=center+width;k++){
    const distance=((k-center)/width)**2+dy*dy;
    if(distance>=1)continue;
    const i=j*cols+((k%cols+cols)%cols);
    s.paint[i]=Math.min(255,s.paint[i]+Math.ceil(135*(1-distance)));
   }
  }
 }
 function glazeTick(dt){
  if(hand){
   const {x,y}=hand,from=hand.last||{x,y,turn:phase};
   const steps=Math.max(1,Math.ceil(Math.hypot(x-from.x,y-from.y)/6));
   for(let j=1;j<=steps;j++){
    const a=j/steps;
    dab(from.x+(x-from.x)*a,from.y+(y-from.y)*a,from.turn+(phase-from.turn)*a);
   }
   hand.last={x,y,turn:phase};
  }
  for(let i=0;i<levels.length;i++)levels[i]=Math.min(s.paint[i]/255,levels[i]+dt*3.8);
 }
 const tools=new Image();

 function drawBrush(height){
  if(!tools.naturalWidth)return;
  const x=hand?.x??123,y=hand?.y??245;
  const wet=hand&&brushContact(x,y);
  c.save();
  c.translate(x,y-302+height);
  c.rotate(x>80?-.61:.67);
  c.shadowColor='#40241244';c.shadowBlur=6;c.shadowOffsetY=4;
  c.drawImage(tools,1150,0,205,1024,-20,wet?-172:-186,40,wet?177:191);
  c.restore();
 }
 cv.onpointerdown=e=>{
  if(hand)return;
  const [x,y]=point(e);
  cv.setPointerCapture(e.pointerId);
  hand={x,y,startX:x,startY:y,height:s.height,profile:s.radii.slice(),side:x<0?-1:1,row:clamp((y-302+s.height)*32/s.height,0,32),wheel:y>312};
  if(review)return;
  if(s.step===1&&Math.hypot(x,y-233)<117){s.knead=Math.min(6,s.knead+1);pulse=1}
  if(s.step===9)hand.branch=s.branches.slice().sort((a,b)=>Math.hypot(a.x-x,a.y+175-y)-Math.hypot(b.x-x,b.y+175-y))[0];
  work(x,y,0,0);progress();
 };
 cv.onpointermove=e=>{
  if(!hand||!cv.hasPointerCapture(e.pointerId))return;
  const [x,y]=point(e);work(x,y,x-hand.x,y-hand.y);hand.x=x;hand.y=y;progress();
 };
 cv.onlostpointercapture=()=>{hand=null;rotation=1;saveProgress()};
 const ellipse=(x,y,w,h,col)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=col;c.fill()};
 function grad(x,w,stops){
  const g=c.createLinearGradient(x,0,x+w,0);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
 }
 function line(path,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke(path)}
 function wheel(){
  ellipse(0,339,158,32,'#54362133');
  const wood=grad(-154,308,['#5a301b','#b57844','#daa367','#965327','#502d20']);
  for(let i=23;i>=0;i--)ellipse(0,310+i,154,39,i===0?'#cd9963':i%7?wood:'#60361e');
  c.save();c.translate(0,310);c.scale(1,.25);
  for(let j=0;j<40;j++){
   const p=new Path2D();p.arc(0,0,30+3*j,phase+j,phase+j+5);line(p,j%3?'#7e471044':'#ffde9999',1.5);
  }
  c.restore();ellipse(0,305,92,17,'#42291a55');
 }
 const motifs=[
 'M-23 14Q-24 -7 0 -25Q24 -7 23 14Q0 29 -23 14M0 -24V17M-19 7Q-10 5 0 15Q7 6 18 5',
 'M-32 6Q-12 -28 5 0T32 -6M-17 -5Q-20 -26 1 -18Q-1 -6 -17 -5M11 8Q26 0 24 20Q10 23 11 8',
 'M-32 6Q-16 -15 0 6T32 6M-32 15Q-16 -6 0 15T32 15M-32 -3Q-16 -24 0 -3T32 -3',
 'M-32 10Q-25 -5 -16 3C-32 -21 4 -26 7 -9C24 -19 31 7 16 7H0Q-12 7 -6 -4Q1 -10 4 -2M-32 14H32',
 'M-32 17L18 -8L32 -18M-9 6L-13 -12M4 -6C-12 -19 8 -29 10 -17C22 -31 32 -10 20 -8C36 2 17 14 13 4C4 20 -9 3 4 -6Z'
 ].map(d=>new Path2D(d));
 function vessel(o,finished,turn){
  const {scale,top}=geometry(o);
  c.save();c.translate(0,top);c.scale(scale,scale);
  const r=o.radii,h=o.height,lip=r[0],foot=r[32],dy=h/32;
  const clay=['#865136','#b67c54','#e9b681','#d39b6d','#bc8258','#945835','#724129'];
  const glaze=['#496362',colors[o.glaze],'#fffef3',colors[o.glaze],colors[o.glaze],'#7c9992','#466260'];
  for(let j=12;j>0;j--)ellipse(3,h+3,foot+j*1.4,foot*.145+j*.56,'#391e1010');
  if(!renderer?.(c,o,finished,turn,colors[o.glaze],levels)){
  ellipse(0,h,foot,foot*.19,finished?'#63827a':'#885333');
  const silhouette=new Path2D();
  for(let i=0;i<=32;i++)silhouette.lineTo(r[i],i*dy);
  for(let i=32;i>=0;i--)silhouette.lineTo(-r[i],i*dy);
  silhouette.closePath();
  c.save();c.clip(silhouette);
  const strips=finished?160:32;
  for(let index=0;index<strips;index++){
   const t=index*32/strips,j=Math.floor(t),step=h/strips;
   const a=r[j]+(r[j+1]-r[j])*(t-j),b=a+(r[j+1]-r[j])*32/strips,y=index*step;
   const path=new Path2D();path.moveTo(-a,y);path.lineTo(a,y);path.lineTo(b,y+step+1);path.lineTo(-b,y+step+1);path.closePath();
   const coated=finished||o.coat[j];
   c.fillStyle=grad(-a,2*a,coated?glaze:clay);c.fill(path);
   c.fillStyle=coated&&o.hot>1?'#cd813941':b<a?'#57261713':'#fff4ca0c';c.fill(path);
   if(!finished&&s.step===4){
    c.save();c.clip(path);c.fillStyle=grad(-a,2*a,glaze);
    for(let k=-32;k<32;k++){
     const col=(Math.round((Math.asin(k/32)-turn)*64/(2*Math.PI))%64+64)%64;
     c.globalAlpha=Math.min(1,levels[j*64+col]*2);c.fillRect(a*k/32,y,a/32+1,step+1);
    }
    c.restore();
   }
   if(!coated){c.fillStyle='#7a3c1a22';c.fillRect(-a,y,a*2,.7)}
  }
  const mid=Math.round(32*(o.form<2?.45:.63)),width=r[mid];
  if(o.carve){
   c.save();c.translate(0,mid*dy);
   const clip=new Path2D();clip.rect(-width,-31,width*2*o.carve,62);c.clip(clip);
   for(let i=0;i<10;i++){
    const a=turn+i*Math.PI/5,z=Math.cos(a);if(z<=0)continue;
    c.save();c.translate(Math.sin(a)*width,4*z);c.scale(z*width/104,Math.min(1,h/175));
    line(motifs[o.pattern],'#ffffebaf',3);c.translate(0,-1.6);line(motifs[o.pattern],finished?'#395f5fb0':'#693d2ba8',2);c.restore();
   }
   c.restore();
  }
  c.restore();
  ellipse(0,0,lip,lip*.205,finished?'#fffff6':'#ffdcaf');
  ellipse(0,1,lip-4,(lip-4)*.19,grad(-lip,2*lip,finished?['#648481','#314d4e','#a4bcb1']:['#915938','#552b18','#c68957']));
  if(finished){
   for(let i=4;i<31;i++){
    ellipse(r[i]*(-.54+.08*Math.sin(turn)),i*dy,r[i]*.045,dy*.7,'#ffffff55');
   }
  }
  }
  if(!review&&s.step===2){
   c.setLineDash([4,4]);
   for(const side of [-1,1]){
    const guide=new Path2D();for(let i=0;i<=32;i++)guide.lineTo(side*target(i),h-forms[s.form][1]*(1-i/32));
    line(guide,'#fff9df',4);line(guide,'#99442a',1.8);
   }
   c.setLineDash([]);
  }
  if(!review&&s.step===4)drawBrush(h);
  if(!review&&hand&&s.step===3){
   const brush=s.step===4;
   c.save();c.translate(hand.x,hand.y-302+h);c.rotate(.75);
   const shaft=new Path2D();shaft.roundRect(-4,-94,8,74,4);c.fillStyle=grad(-4,8,['#51311d','#cf995b','#73411f']);c.fill(shaft);
   c.fillStyle='#987b45';c.fillRect(-5,-29,10,10);
   c.fillStyle=brush?colors[s.glaze]:'#8d8270';
   c.fill(new Path2D(brush?'M-5 -19Q-13 -6 0 4Q11 -9 5 -19Z':'M-4 -19L0 1L4 -19Z'));c.restore();
  }
  c.restore();
  for(const branch of o.branches){
   const x=branch.x,y=top+branch.y;
   const distance=Math.hypot(x,y-top),size=Math.min(88,distance*1.18);
   c.save();c.translate(x,y);c.rotate(Math.atan2(x,top-y));
   line(new Path2D('M0 '+distance+' Q-3 '+distance*.79+' 0 '+size*.55),'#524a2b',2.4);
   c.rotate(-.79);
   const img=imgs[branch.i];if(img.naturalWidth)c.drawImage(img,-size/2,-size/2,size,size);
   c.restore();
  }
 }
 function snapshot(o){
  // The live wheel also paints file:// tools, so its pixels cannot be exported.
  const out=document.createElement('canvas'),live=c;
  out.width=out.height=240;
  try{
   c=out.getContext('2d');
   c.scale(240/380,240/380);c.translate(190,0);
   vessel(o,true,phase);
   return out.toDataURL('image/webp',.86);
  }catch(error){
   if(error.name!=='SecurityError')throw error;
   return 'assets/cutouts/celadon.png';
  }finally{c=live}
 }
 let strikeTime=-Infinity;
 function flame(x,y,h,w,t){
  c.save();c.translate(x,y);c.scale(w,h);
  const sway=Math.sin(t*.009+x)*.34;
  const tongue=new Path2D();
  tongue.moveTo(-1,0);
  tongue.bezierCurveTo(-1.1,-.44,.2,-.48,sway,-1);
  tongue.bezierCurveTo(.2,-.65,1.5,-.36,.86,0);
  tongue.quadraticCurveTo(0,.18,-1,0);
  const fire=c.createLinearGradient(0,0,0,-1);
  fire.addColorStop(0,'#ff6d1400');
  fire.addColorStop(.23,'#ffb245ce');
  fire.addColorStop(.53,'#ff751cad');
  fire.addColorStop(1,'#ef491500');
  c.fillStyle=fire;c.fill(tongue);c.restore();
 }
 function kiln(t){
  if(!tools.naturalWidth)return;
  c.save();
  // Draw heat and the match in the same coordinates as the painted kiln.
  c.translate(-182,3);
  c.scale(.32,.32);
  c.drawImage(tools,0,0,1140,1024,0,0,1140,1024);
  const elapsed=t-strikeTime;
  if(s.heat>0){
   c.save();
   c.clip(new Path2D('M257 908L257 546C257 306 550 252 604 490L604 896Z'));
   c.globalCompositeOperation='screen';
   const heat=s.heat/100;
   const glow=c.createRadialGradient(475,735,15,475,735,390);
   glow.addColorStop(0,'#ff921c');glow.addColorStop(.58,'#d33c0caa');glow.addColorStop(1,'#8e200000');
   c.globalAlpha=heat;c.fillStyle=glow;c.fillRect(250,330,370,600);
   for(let i=0;i<13;i++){
    const x=363+i*19;
    const y=782+35*Math.sin(i*4.13);
    c.globalAlpha=.32+.38*heat;
    flame(x,y,heat*(220+93*Math.sin(t*.005+i*4)),22+i%4*4,t);
   }
   for(let i=0;i<22;i++){
    const rise=(t*.00047+i*.317)%1;
    c.globalAlpha=heat*(1-rise);
    ellipse(466+Math.sin(i*37+rise)*110,738-rise*310,2,4,'#ffcc78');
   }
   c.restore();
  }
  if(!s.lit||elapsed<850){
   const slide=s.lit?clamp(elapsed/550,0,1):0;
   c.translate(660-164*slide,568+127*slide);
   c.rotate(2.08);
   c.drawImage(tools,1412,25,60,980,-14,-438,28,449);
   c.rotate(-2.08);
   if(s.lit)flame(0,0,78,18,t);
  }
  c.restore();c.fillStyle='#b78962';c.fillRect(-130,338,260,8);c.fillStyle='#396959';c.fillRect(13,338,70,8);ellipse(-130+2.6*s.heat,342,6,10,'#a33521');
 }
 let pulse=0;
 function tick(t){
  if(!dialog.open)return;
  const dt=clamp((t-previous)/1000,0,.06);previous=t;
  if(!review&&s.step===4){
   glazeTick(dt);
   progress();
  }
  if(!hand||(!review&&s.step<5&&s.step!==3))phase+=dt*rotation*(review||s.step>=6?.28:s.step===4?2.5:1.65);
  c.clearRect(0,0,380,380);c.save();c.translate(190,0);
  if(!review&&s.step===5){
   if(s.lit&&s.hold<4){
    s.heat=Math.max(0,s.heat-7*dt);
    if(s.heat>=55&&s.heat<=82)s.hold=Math.min(4,s.hold+dt);
    if(s.heat>82)s.hot+=dt;
   }
   kiln(t);progress();
  }else{
   wheel();
   if(!review&&s.step===1){
    pulse=Math.max(0,pulse-dt*4);
    const w=97+18*pulse;
    const clay=grad(-w,w*2,['#83492f','#e2ac79','#be8154','#844b2e']);
    ellipse(0,234+15*pulse,w,80-15*pulse,clay);
    for(let i=s.knead;i<6;i++)line(new Path2D('M-62 '+(207+i*13)+'q56 18 120 -5'),'#81452588',2);
   }else vessel(review||s,!!review||s.step>=6,phase);
   if(opening>0){
    opening=Math.max(0,opening-dt*.75);c.globalAlpha=opening;
    c.fillStyle='#ffdea6';c.fillRect(-190,0,380,380);
    for(let i=0;i<14;i++)ellipse(Math.sin(i*9)*148,opening*365-i*12,60,32,'#fff6de88');
    progress();
   }
  }
  c.restore();frame=requestAnimationFrame(tick);
 }
 return {bill,refresh,open,state:s,arranging};
}
