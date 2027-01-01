distributeGoods();
const allItems = new Map(Object.values(rooms).flatMap(room => room.goods.map(item => [item.name,item])));
const campaignGoods = chapters.flatMap(chapter => chapter.loose);
const looseNames = campaignGoods;
const campaignReturns = () => campaignGoods.filter(name=>returned.has(name)).length;
const toyParts = ['面具','提线木偶'];
const orderDialog = document.querySelector('.long-order');
const orderBody = orderDialog.querySelector('.order-body');
const orderTabs = orderDialog.querySelector('.bill-tabs');
let viewed = level();
function node(tag,text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function roomChapter() {
  const index = chapterEntrances.indexOf(currentRoom);
  return index < 0 ? level() : index;
}
function has(name) { return made.has(name) || !!allItems.get(name)?.found(); }
function pendingLoose() {
  return looseNames.filter(name => !toyParts.includes(name) && has(name) && !returned.has(name));
}
function illustration(name) {
  if (name === '提线木偶') {
    const puppet = illustration('木偶').cloneNode();
    puppet.removeAttribute('data-puppet-body');
    return puppet;
  }
  const item = allItems.get(name);
  if (item) return (item.slot || frameGood).querySelector('img');
  if (name === '纸灯') return cartLantern;
  const crafted={'黄酒':'rice-wine','泥人':'clay-child','斗笠':'rain-hat','童玩套装':'toy-set','行路雨具':'rain-set'};
  if(crafted[name]){const img=new Image();img.src='assets/cutouts/'+crafted[name]+'.svg';return img}
  const files={'雨伞':'folded-oil-paper-umbrella'};
  if(files[name]){const img=new Image();img.src='assets/cutouts/'+files[name]+'.webp';return img}
  const parts = chapters.flatMap(c => c.steps).find(step => step[0] === name)[1];
  return illustration(parts[0]);
}
function action(parent,label,fn,disabled=false) {
  const b = node('button',label);
  b.className = 'ledger-close';
  b.type = 'button';
  b.disabled = disabled;
  b.onclick = fn;
  parent.append(b);
  return b;
}
let leafImage = saved?.leafImage || '';
function openWeave(product = '竹扇') {
  const cake = product === cakeName;
  const cloth = product === '双色布';
  const leaf = product === '茶叶拓笺';
  const dialog = document.createElement('dialog');
  const frame = document.createElement('iframe');
  frame.title = cake ? cakeName : leaf ? '一叶留青' : cloth ? '番外 · 古法织布' : '巧制竹扇';
  frame.src = cake ? 'spring-cake.html' : leaf ? 'leaf-print.html' : cloth ? 'loom.html' : 'bamboo-weave.html';
  const options=new URLSearchParams({seed:String(layoutSeed),volume:journey.data.volume});
  if(journey.data.reduce)options.set('still','1');
  if(!journey.data.sound)options.set('mute','1');
  journey.data.owned.forEach(n=>options.append('own',n));
  if(journey.data.worn.includes('青玉扇坠'))options.append('own','佩挂青玉');
  frame.src+='?'+options;
  frame.style.cssText = 'display:block;width:min(94vw,480px);height:min(90dvh,680px);border:0';
  dialog.style.cssText = 'padding:0;border:2px solid #86643d';
  function receive(event) {
    if (event.source !== frame.contentWindow) return;
    if(event.data?.type==='work-art'){
      const {label,image}=event.data;
      if(typeof label==='string'&&typeof image==='string'&&image.startsWith('data:image/jpeg;base64,')){
        journey.record?.(product,label,image);
        journey.fuse(product,undefined,image,label);
        if(!cake){made.add(product);refreshTasks()}
      }
      return;
    }
    if (event.data === 'weave-close') dialog.close();
    if (cake) {
      if(event.data?.type==='cake-finished' && (['梅花','海棠','团圆'].includes(event.data.shape)||event.data.shape==='六瓣雪花'&&journey.data.owned.includes('六瓣雪花模'))){
        cakeShape=event.data.shape;
        made.add(cakeName);
        refreshTasks();
        dialog.close();
      }
      return;
    }
    if (leaf) {
      if (event.data?.type === 'leaf-finished' && typeof event.data.image === 'string' && event.data.image.startsWith('data:image/jpeg;base64,')) {
        leafImage = event.data.image;
        made.add(product);
        refreshTasks();
      }
      return;
    }
    if (event.data === (cloth ? 'cloth-finished' : 'weave-finished') && !made.has(product)) {
      made.add(product);
      refreshTasks();
    }
  }
  window.addEventListener('message', receive);
  dialog.onclose = () => {
    window.removeEventListener('message', receive);
    dialog.remove();
  };
  dialog.append(frame);
  document.body.append(dialog);
  dialog.showModal();
}
function renderBill() {
  if(chapters[viewed]?.workshop)viewed=chapters[viewed].workshop;
  if(viewed==="pottery")return pottery.bill();
  if(viewed==='cake')return renderCakeBill();
  if (viewed === 'cloth') {
    const handed = delivered.has('双色布');
    for (const tab of orderTabs.children) tab.setAttribute('aria-pressed', String(tab === clothTab));
    orderBody.replaceChildren(node('h3', '番外 · 古法织布'));
    orderBody.append(node('p', handed ? '双色布 · 已交付' : made.has('双色布') ? '双色布 · 制作完成' : '选两色线，交替踩下踏板，走梭、打纬后取下双色布。'));
    action(orderBody, made.has('双色布') ? '再织一幅' : '开始织布', () => openWeave('双色布'));
    if (made.has('双色布') && !handed) {
      action(orderBody, '交给陆阿翁', () => {
        delivered.add('双色布');
        refreshTasks();
      });
    }
    return;
  }
  if (viewed === 'fan') {
    for (const tab of orderTabs.children) tab.setAttribute('aria-pressed',String(tab === fanTab));
    const finished = made.has('竹扇');
    orderBody.replaceChildren(node('h3','巧制竹扇'));
    const steps = node('div','');
    steps.className = 'bill-materials';
    steps.append(billItem(illustration('竹篾'),'竹篾'),billItem(illustration('蒲扇'),'竹扇'));
    orderBody.append(steps,node('p',finished ? '竹扇 · 制作完成' : '编好七道竹篾，选扇形、描边，再装上扇柄。'));
    if(finished&&!delivered.has('竹扇'))action(orderBody,'去找货郎',journey.vendor);
    if(delivered.has('竹扇'))orderBody.append(node('p','已交付陆阿翁'));
    action(orderBody,finished ? '再做一把' : '开始制扇',()=>openWeave());
    return;
  }
  const chapter = chapters[viewed];
  orderBody.replaceChildren(node('h3',chapter.title));
  [...orderTabs.children].forEach((tab,i)=>{
    tab.setAttribute('aria-pressed',String(i===viewed));
  });
  if (viewed === finalChapter) {
    const printed = made.has('茶叶拓笺');
    orderBody.append(node('h4', printed ? '一叶留青 · 已拓好' : '茶铺小单 · 一叶留青'));
    action(orderBody, printed ? '再拓一张' : '开始拓印', () => openWeave('茶叶拓笺'));
    if (printed && leafImage) {
      const preview = new Image();
      preview.src = leafImage;
      preview.alt = '上次拓好的茶叶笺';
      preview.style.cssText = 'display:block;width:60%;margin:10px auto';
      orderBody.append(preview);
    }
  }
  for (const [product,parts] of chapter.steps) {
    orderBody.append(node('h4',product+(made.has(product)?' · 制作完成':'')));
    const strip = document.createElement('div');
    strip.className = 'bill-materials';
    strip.style.setProperty('--material-columns', Math.min(parts.length, 3));
    for (const name of parts) {
      const figure = billItem(illustration(name),name);
      strip.append(figure);
      if (!placements[name]) continue;
      const [,key,,,hint] = placements[name];
      const location = has(name) ? (made.has(product)?'已用':'✓ 已得') : rooms[key].name+' · '+hint;
      const description = node('small', location.slice(0, -2));
      const ending = node('span', location.slice(-2));
      ending.className = 'hint-ending';
      description.append(ending);
      figure.append(description);
    }
    orderBody.append(strip);
    const result=node('div','↓　'+product+(delivered.has(product)?' · 已交':made.has(product)?' · 已制成':''));
    result.className='recipeResult';
    if(made.has(product))result.prepend(billItem(illustration(product),''));
    orderBody.append(result);
    if(product==='童玩套装')orderBody.append(node('p','面具、提线木偶随套装一并归还。'));
    if (!made.has(product)) {
      journey.recipe(orderBody,viewed,product,parts);
    }
  }
  if (made.has(chapter.product)) {
    if(!delivered.has(chapter.product))action(orderBody,'去找货郎',journey.vendor);
    orderBody.append(node('p',delivered.has(chapter.product)?'已交付陆阿翁':'制作完成，可交给陆阿翁。'));
  }
}
function requirement(index) {
  const c=chapters[index];
  const count=index===finalChapter?campaignReturns():c.loose.filter(n=>returned.has(n)).length;
  const product=c.product+' · '+(delivered.has(c.product)?'已交付':made.has(c.product)?'待交付':'待制作');
  const scope=index===finalChapter?'全镇总账':'主线';
  const progress=(count>=c.quota?'归还目标已达成 ':'归还 ')+Math.min(count,c.quota)+'/'+c.quota;
  const extra=c.loose.filter(n=>!returned.has(n));
  const optional=index!==finalChapter&&count>=c.quota&&extra.length?'（终章前待补：'+extra.join('、')+'）':'';
  return product+'　'+scope+' · '+progress+optional;
}
function pendingProducts(){
  return chapters.filter(c=>!c.localDelivery&&made.has(c.product)&&!delivered.has(c.product)).map(c=>c.product);
}
function pendingProduct(){return pendingProducts()[0]}
function collectStamps(goods=returned,products=delivered,completed=completedChapters){
  const stamps=[];
  for(const [index,chapter] of chapters.entries()){
    if(completed.has(chapter.product))continue;
    const total=(index===finalChapter?campaignGoods:chapter.loose).filter(n=>goods.has(n)).length;
    if(!products.has(chapter.product)||total<chapter.quota)break;
    completed.add(chapter.product);
    stamps.push(index);
  }
  return stamps;
}
function settle(kind='all') {
  if (currentRoom!=='street' || !scene.classList.contains('exploring')) return;
  const batch=kind==='product'?[]:pendingLoose();
  const products=kind==='loose'?[]:pendingProducts();
  if(!batch.length&&!products.length)return;
  for(const product of products){
    delivered.add(product);
    if(product==='童玩套装')toyParts.forEach(n=>returned.add(n));
  }
  batch.forEach(n=>returned.add(n));
  let receipt='陆阿翁收下'+[...batch,...products].join('、')+'。';
  const stamps=collectStamps();
  for(const index of stamps)receipt+=chapters[index].title+'已完成，获一枚货郎印。';
  viewed=level();
  const entries=refreshTasks();
  journey.receipt(receipt,stamps,entries);
}
function workThumbnail(name,fallback){
  const image=Object.values(journey.data.works[name]||{}).at(-1)?.image;
  if(!image)return illustration(fallback).cloneNode();
  const img=new Image();img.src=image;img.alt=name;return img;
}
function refreshCampaign() {
  const pending=pendingLoose();
  const here=rooms[currentRoom].goods;
  const gathered=here.filter(item=>item.found());
  const owed=gathered.filter(item=>pending.includes(item.name));
  document.querySelector('.collection-heading').textContent=rooms[currentRoom].name+' · 场景收集 '+gathered.length+'/'+here.length+'，待归还 '+owed.length+' 件'+(currentRoom==='springBanquet'?' · 采花 '+flowers.size+'/3':'');
  for(const room of Object.values(rooms)){
    for(const item of room.goods) {
      if(!item.slot) continue;
      item.row.hidden = !item.found();
      const used=chapters.some(ch=>ch.steps.some(([product,parts])=>made.has(product)&&parts.includes(item.name)));
      const use=chapters.flatMap(c=>c.steps).find(([,parts])=>parts.includes(item.name));
      const state=returned.has(item.name)?'已还':item.found()?(toyParts.includes(item.name)?'留作童玩套装':looseNames.includes(item.name)?'待还':used?'已用':use?'用于'+use[0]:'已得'):'待寻';
      item.state.textContent=item.row.dataset.state=state;
    }
    room.tray?.style.setProperty('--columns',Math.max(1,room.goods.filter(i=>i.slot).length));
  }
  const entries=journey.rewards();
  const coins=journey.balance();
  const balance=document.querySelector('.balance');
  const previous=Number(balance.textContent)||0;
  cancelAnimationFrame(balance.counter);
  balance.textContent=coins;
  if(coins>previous&&!journey.data.reduce&&scene.classList.contains('collecting')){
    const start=performance.now();
    const countUp=t=>{
      const f=Math.min(1,Math.max(0,(t-start)/520));
      balance.textContent=Math.round(previous+f*(coins-previous));
      if(f<1)balance.counter=requestAnimationFrame(countUp);
    };
    balance.counter=requestAnimationFrame(countUp);
  }
  ledger.querySelector('.purse').textContent='钱袋 '+coins+' 文 · 货郎印 '+completedChapters.size+' 枚 · 散货已还 '+campaignReturns()+'/'+campaignGoods.length;
  const stock=ledger.querySelector('.crafted-stock');
  stock.replaceChildren();
  for(const ch of chapters) for(const [product] of ch.steps) {
    if (!made.has(product)) continue;
    const row=node('li','');
    row.append(illustration(product).cloneNode(),product,node('small',delivered.has(product)?'已交付':product===ch.product?'待交付':made.has(ch.product)?'已用':'已制成'));
    row.firstChild.removeAttribute('class');row.firstChild.removeAttribute('hidden');
    stock.append(row);
  }
  if (made.has('双色布')) {
    const row = node('li', '');
    row.append(workThumbnail('双色布','围巾'), '双色布', node('small', delivered.has('双色布') ? '已交付' : '待交付'));
    stock.append(row);
  }
  if (made.has('茶叶拓笺')) {
    const printRow = node('li','');
    const thumbnail = new Image();
    thumbnail.src = leafImage || illustration('茶叶').src;
    thumbnail.alt = '茶叶拓笺';
    printRow.append(thumbnail, '茶叶拓笺', node('small','已制成'));
    stock.append(printRow);
  }
  if (made.has('竹扇')) {
    const row=node('li','');
    row.append(workThumbnail('竹扇','蒲扇'),'竹扇',node('small',delivered.has('竹扇')?'已交付':'待交付'));
    stock.append(row);
  }
  if(made.has(cakeName)){
    const row=node('li',cakeName+' · '+cakeShape);
    row.prepend(workThumbnail(cakeName,'桃花手帕'));
    row.append(node('small',delivered.has(cakeName)?'已交付':'待交付'));
    stock.append(row);
  }
  refreshFlowers();
  pottery.refresh(stock);
  refreshSearchProps();
  const materialStock=ledger.querySelector('.order-stock');
  const materials = materialStock.querySelector('ul');
  materials.replaceChildren();
  for (const item of allItems.values()) {
    if (looseNames.includes(item.name)) continue;
    if (item.row) {
      materials.append(item.row);
    } else if (item.found()) {
      const row=node('li','');
      row.append(illustration(item.name).cloneNode(),item.name,node('small',made.has('纸灯')?'已用':'已得'));
      materials.append(row);
    }
  }
  materialStock.hidden = !materials.querySelector('li:not([hidden])');
  cartLantern.hidden=!delivered.has('纸灯');
  delivery.hidden=false;
  document.querySelector('.master-talk').textContent=pending.length||pendingProduct()?'陆阿翁 · 交货':'陆阿翁';
  renderBill();
  journey.update();
  return entries;
}
const chapterTabs=chapters.map((c,i)=>action(orderTabs,c.title,()=>{viewed=i;renderBill()}));
const clothTab = action(orderTabs, '番外 · 古法织布', () => {
  viewed = 'cloth';
  renderBill();
});
const fanTab=chapterTabs[3];
const cakeName = '春宴花糕';
const flowers = new Set(blossoms.map(b=>b[0]).filter(n=>saved?.flowers?.includes(n)));
let cakeShape = saved?.cakeShape || '';
const cakeTab=chapterTabs[5];
function showCakeBill(){
  stopInertia();
  viewed='cake';
  renderBill();
  orderDialog.showModal();
  orderDialog.scrollTop=0;
}
const flowerButtons=blossoms.map(([name,x,y],i)=>{
  const b=action(rooms.springBanquet.layer,'',()=>{
    if(suppressClick || flowers.has(name)) return;
    flowers.add(name);journey.progress?.();journey.sound?.(830);
    refreshTasks();
    if(flowers.size===blossoms.length)showCakeBill();
    else if(pottery.arranging())pottery.open();
  });
  b.className='spring-flower';
  b.setAttribute('aria-label','采'+name);
  b.style.left = (100 * x / 3024) + '%';
  b.style.top = (100 * y / 1296) + '%';
  b.innerHTML = blossomArt(i, true);
  return b;
});
const flowerSlots=blossoms.map(([name],i)=>{
  const slot=node('li','');
  slot.className='collection-slot';
  const img=new Image();
  img.alt=name;
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    blossomArt(i).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
  );
  slot.append(img);
  return slot;
});
function refreshFlowers(){
  flowerButtons.forEach((b,i)=>{
    const picked=flowers.has(blossoms[i][0]);
    b.hidden=picked;
    flowerSlots[i].classList.toggle('collected',picked);
  });
  if(currentRoom!=='springBanquet') return;
  const tray=rooms.springBanquet.tray;
  const slots=rooms.springBanquet.goods.map(item=>item.slot).filter(Boolean);
  tray.style.setProperty('--columns',slots.length+flowerSlots.length);
  tray.replaceChildren(...slots,...flowerSlots);
}
function renderCakeBill(){
  for(const tab of orderTabs.children)tab.setAttribute('aria-pressed',String(tab===cakeTab));
  orderBody.replaceChildren(node('h3',cakeName));
  if(!made.has(cakeName))orderBody.append(node('p',flowers.size===blossoms.length?'可制糕':'采花 '+flowers.size+' / '+blossoms.length));
  if(made.has(cakeName)){
    orderBody.append(node('p',cakeShape+' · '+cakeName+' · '+(delivered.has(cakeName)?'已送上春宴':'花纹初现，正好上席。')));
    if(!delivered.has(cakeName))action(orderBody,'送上春宴',()=>{delivered.add(cakeName);refreshTasks()});
  }
  orderBody.append(node('p','采齐梅花、杏花和桃花，捣花拌粉，入木模压出一枚花糕。'));
  const strip=node('div','');
  strip.style.cssText='display:flex;text-align:center;gap:4px;margin:14px 0';
  blossoms.forEach(([name,,,hint],i)=>{
    const item=node('div','');
    item.style.flex='1';
    item.innerHTML=blossomArt(i)+name+'<br><small>'+(flowers.has(name)?'已采':hint)+'</small>';
    strip.append(item);
  });
  orderBody.append(strip);
  if(currentRoom!=='springBanquet'||roomView!=='main')action(orderBody,'前往春宴雅集',()=>journey.ui.go('springBanquet',showCakeBill));
  else if(flowers.size<blossoms.length)action(orderBody,'回庭中采花',()=>orderDialog.close());
  else action(orderBody,made.has(cakeName)?'再做一枚':'开始制糕',()=>openWeave(cakeName));
}
function openFanBill() {
  stopInertia();
  viewed='fan';
  renderBill();
  orderDialog.showModal();
  orderDialog.scrollTop=0;
}
const fanSign = action(rooms.bamboo.layer,'巧制竹扇',openFanBill);
fanSign.className = 'fan-sign';
fanSign.setAttribute('aria-label', '巧制竹扇');
fanSign.textContent = '';
document.querySelector('.order-link').onclick=()=>{
  if(currentRoom==='porcelain'||(currentRoom==='springBanquet' && pottery.arranging()))return pottery.open();
  if(currentRoom==='springBanquet')return showCakeBill();
  if (currentRoom === 'bamboo') return openFanBill();
  stopInertia(); viewed=currentRoom === 'embroidery' ? 'cloth' : roomChapter();  renderBill(); orderDialog.showModal();
};
frameGood.onclick=()=>{
  if(frameGood.hidden)return;
  const rect=frameGood.getBoundingClientRect();
  frameGood.hidden=true;journey.pick('灯架');
  journey.fly?.('灯架',rect);
};
function restoreProgress(data) {
  // Preserve prior deliveries, including yellow wine, while rebuilding ordered seals.
  for(const name of completedChapters)delivered.add(name);
  completedChapters.clear();
  collectStamps();
  if(completedChapters.size<chapters.length)journey.data.ended=false;
  viewed=level();
  if ((data.found??=[]).includes('提线木偶')) {
    data.found.push('木偶','提线');
    made.add('提线木偶');
  }
  for(const name of data.found) {
    const item=allItems.get(name);
    if(!item) continue;
    if(item.slot){ item.slot.classList.add('collected');item.slot.setAttribute('aria-label',item.name+'，已收集');item.pickup.remove(); }
    else frameGood.hidden=true;
  }
  scene.classList.add('started','pan-right','collecting','collection-view','exploring');
  const cart = scene.querySelector('.cart');
  delete cart.dataset.animation;
  cart.src = 'assets/cutouts/02-cart.webp';
  cart.classList.add('toppled','cart-transition','visible');
  cart.style.animationDelay = '-3s';
  start.disabled = true;
  camera.style.transition = 'none';
  panRatio = Number.isFinite(data.pan) ? data.pan : -1.6;
  placeStreet(data.streetCenter??((.858-panRatio)/7.91078));
  document.querySelector('.collection-panel').hidden = false;
  document.querySelector('.dispatch').hidden = false;
  marker.hidden = teaMarker.hidden = false;
  positionHouse();
  refreshTasks();

  const music = document.getElementById('background-music');
  music.play().catch(() => document.addEventListener('click', () => music.play().catch(console.warn), {once:true}));
}
let resetting=false;
const resetDialog=document.querySelector('.reset-dialog');
resetDialog.querySelector('form').onsubmit=event=>{
  if(event.submitter?.value!=='reset') return;
  event.preventDefault();
  try {
    for(const key of Object.keys(localStorage))if(key.startsWith('linxi-work:'+layoutSeed+':'))localStorage.removeItem(key);
    localStorage.removeItem(saveKey);
  } catch {
    resetDialog.querySelector('p').textContent='无法清空本机存档，请检查浏览器存储权限后重试。';
    return;
  }
  resetting=true;
  location.reload();
};
function writeProgress() {
  if(resetting || !scene.classList.contains('collecting')) return;
  journey.remember();
  const snapshot={journey:journey.data,version:2,seed:layoutSeed,view:roomView,room:currentRoom,pan:panRatio,streetCenter:streetCenter(),stamps:completedChapters.size,completedChapters:[...completedChapters],
    pottery:pottery.state,flowers:[...flowers],cakeShape,leafImage,found:[...allItems.values()].filter(i=>i.found()).map(i=>i.name),made:[...made],
    delivered:[...delivered],returned:[...returned]};
  try {localStorage.setItem(saveKey,JSON.stringify(snapshot))} catch(error){journey.ui.toast('存储空间不足或不可用，进度未保存');console.warn('无法保存游戏进度',error)}
}
async function initializeCampaign(){
  if(saved){
    restoreProgress(saved);
    if(saved.room!=='street' && rooms[saved.room]){
      await enterRoom(saved.room);
      if(saved.view && detailImages[saved.view])await changeRoomView(saved.view);
    }
  } else refreshTasks();
  saveProgress=writeProgress;
  if(saved&&!saved.journey?.journal)writeProgress();
  window.addEventListener('pagehide',writeProgress);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)writeProgress()});
}
function prop(key,file,label,x,y,size){
  const button=document.createElement('button');
  button.type='button';
  button.className='seek-prop';
  button.setAttribute('aria-label',label);
  button.style.left=x+'%';
  button.style.top=y+'%';
  button.style.setProperty('--size',size+'%');
  const img=new Image();
  img.dataset.prop='assets/cutouts/'+file+'.png';
  img.alt='';
  img.draggable=false;
  button.append(img);
  rooms[key].layer.append(button);
  return button;
}
function pickup(name,size){
  const item=allItems.get(name);
  item.pickup.classList.add('seek-item');
  item.pickup.style.setProperty('--size',size+'%');
  return item;
}
function animateFind(target,frames){
  const duration=journey.data.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches?0:500;
  return target.animate(frames,{duration,easing:'ease-in-out',fill:'forwards'}).finished;
}
const dragonfly=pickup('竹蜻蜓',2.6);
dragonfly.beforePickup=img=>animateFind(img,[{rotate:'0deg'},{rotate:'360deg'}]);
const sword=pickup('木剑',4.1);
const basket=prop('bamboo','cover-basket','移开竹篮',55.35,92,3.8);
const wrap=pickup('竹编杯套',2.15);
const cup=prop('porcelain','tea-cup','抬起瓷杯',46.6,90.1,2.5);
for(const [item,cover,move] of [[sword,basket,'-113% 0'],[wrap,cup,'0 -93%']]){
  item.pickup.disabled=true;
  cover.onclick=()=>{
    cover.disabled=true;
    animateFind(cover,[{translate:'0 0'},{translate:move}]);
    item.pickup.disabled=false;
  };
}
pickup('青瓷小碟',2.5);
const cloth=pickup('桃花手帕',2.7);
cloth.beforePickup=img=>animateFind(img,[{rotate:'0deg'},{rotate:'-24deg',translate:'-40% -65%'}]);
const kite=pickup('燕子风筝',3.35);
kite.pickup.classList.add('kite');
const guest=prop('springBanquet','silk-sleeve','查看宾客举袖的方向',67.8,42,2.55);
guest.classList.add('sleeve');
guest.onclick=()=>{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    kite.pickup.animate([{scale:1},{scale:1.25},{scale:1}],{duration:650});
  }
};
function refreshSearchProps(){
  basket.hidden=sword.found();
  cup.hidden=wrap.found();
  guest.hidden=kite.found();
}

const pottery=createPottery();
journey.init();
initializeCampaign().then(()=>journey.resume());
