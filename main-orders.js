distributeGoods();
const allItems = new Map(Object.values(rooms).flatMap(room => room.goods.map(item => [item.name,item])));
const looseNames = chapters.flatMap(chapter => chapter.loose);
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
  const index = chapterEntrances.indexOf(currentRoom === 'bamboo' ? 'tea' : currentRoom);
  return index < 0 ? level() : index;
}
function available(name) {
  return placements[name][0] <= level();
}
function has(name) { return made.has(name) || !!allItems.get(name)?.found(); }
function pendingLoose() {
  return looseNames.filter(name => !toyParts.includes(name) && placements[name][0] <= level() && has(name) && !returned.has(name));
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
function canCraft(product, parts) {
  return (viewed === level()) &&
    (product !== '纸灯' || currentRoom === 'bookshop') &&
    !made.has(product) && parts.every(has);
}
let leafImage = saved?.leafImage || '';
function openWeave(product = '竹扇') {
  const cake = product === cakeName;
  const cloth = product === '双色布';
  const leaf = product === '茶叶拓笺';
  const dialog = document.createElement('dialog');
  const frame = document.createElement('iframe');
  frame.title = cake ? cakeName : leaf ? '一叶留青' : cloth ? '古法织布' : '巧制竹扇';
  frame.src = cake ? 'spring-cake.html' : leaf ? 'leaf-print.html' : cloth ? 'loom.html' : 'bamboo-weave.html';
  frame.style.cssText = 'display:block;width:min(94vw,480px);height:min(90dvh,680px);border:0';
  dialog.style.cssText = 'padding:0;border:2px solid #86643d';
  function receive(event) {
    if (event.source !== frame.contentWindow) return;
    if (event.data === 'weave-close') dialog.close();
    if (cake) {
      if(event.data?.type==='cake-finished' && ['梅花','海棠','团圆'].includes(event.data.shape)){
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
  [...orderTabs.children].forEach((tab, index) => {
    if (index < chapters.length) tab.disabled = index > level();
  });
  clothTab.disabled = !roomOpen('embroidery');
  fanTab.disabled = !roomOpen('bamboo');
  if(viewed==='cake')return renderCakeBill();
  if (viewed === 'cloth') {
    const handed = delivered.has('双色布');
    for (const tab of orderTabs.children) tab.setAttribute('aria-pressed', String(tab === clothTab));
    orderBody.replaceChildren(node('h3', '古法织布'));
    orderBody.append(node('p', handed ? '双色布 · 已交付' : made.has('双色布') ? '双色布 · 制作完成' : '选两色线，交替踩下踏板，走梭、打纬后取下双色布。'));
    action(orderBody, made.has('双色布') ? '再织一副' : '开始织布', () => openWeave('双色布'));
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
    action(orderBody,finished ? '再做一把' : '开始制扇',()=>openWeave());
    return;
  }
  const chapter = chapters[viewed];
  orderBody.replaceChildren(node('h3',chapter.title));
  [...orderTabs.children].forEach((tab,i)=>{
    tab.setAttribute('aria-pressed',String(i===viewed));
  });
  if (viewed === 3) {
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
      const location = has(name) ? '已得' : rooms[key].name+' · '+hint;
      const description = node('small', location.slice(0, -2));
      const ending = node('span', location.slice(-2));
      ending.className = 'hint-ending';
      description.append(ending);
      figure.append(description);
    }
    orderBody.append(strip);
    if (!made.has(product)) {
      const elsewhere = product==='纸灯' && currentRoom!=='bookshop';
      action(orderBody,elsewhere?'到书坊糊灯':'制作'+product,()=>{
        if (!canCraft(product, parts)) return;
        made.add(product);
        refreshTasks();
      },!canCraft(product, parts));
    }
  }
  if (viewed === 3 && !roomOpen('bamboo')) orderBody.append(node('p','交付黄酒并归还茶铺的四件散货后，将开放竹作工坊。'));
  if (made.has(chapter.product)) {
    orderBody.append(node('p',delivered.has(chapter.product)?'已交付陆阿翁':'制作完成，可交给陆阿翁。'));
  }
}
function requirement(index) {
  const c=chapters[index];
  const count=index===3?returned.size:c.loose.filter(n=>returned.has(n)).length;
  return c.product+' · '+(delivered.has(c.product)?'已交付':made.has(c.product)?'待交付':'待制作')+'　'+(index===3?'总账':'本关')+'已归还 '+count+'/'+c.quota+' 件';
}
function settle(kind='all') {
  if (currentRoom!=='street' || !scene.classList.contains('exploring')) return;
  const bambooWasOpen = roomOpen('bamboo');
  const c=chapters[level()];
  const batch=kind==='product'?[]:pendingLoose();
  const give=kind!=='loose' && made.has(c.product) && !delivered.has(c.product);
  if (!batch.length && !give) return;
  if(give) {
    delivered.add(c.product);
    if(c.product==='童玩套装') toyParts.forEach(n=>returned.add(n));
  }
  batch.forEach(n=>returned.add(n));
  let receipt='陆阿翁收下'+[...batch,...(give?[c.product]:[])].join('、')+'。';
  if(batch.length) receipt+='散货共得 '+batch.length*3+' 文。';
  if (!bambooWasOpen && roomOpen('bamboo')) receipt += '茶铺任务已完成，竹作工坊现已开放。';
  const total=level()===3?returned.size:c.loose.filter(n=>returned.has(n)).length;
  if(stamps<4 && delivered.has(c.product) && total>=c.quota) {
    stamps++;
    viewed=level();
    receipt+=['获第一枚印，开放庭院。','获第二枚印，开放绣坊。','获第三枚印，开放茶铺。','获第四枚印，散货账已结清。'][stamps-1];
  }
  refreshTasks();
  showLedger(receipt);
}
function refreshCampaign() {
  const chapter = roomChapter();
  const c=chapters[chapter];
  const pending=pendingLoose();
  const localTasks = currentRoom === 'tea' || currentRoom === 'bamboo';
  const taskTitle = currentRoom === 'bamboo' ? rooms.bamboo.name : c.title;
  const targets = localTasks ? c.loose.filter(name => placements[name][1] === currentRoom) : c.loose;
  const found = targets.filter(has);
  const handedIn = targets.filter(name => returned.has(name)).length;
  const status = taskTitle+' · 已找到 '+found.length+'/'+targets.length+'，待归还 '+(found.length-handedIn)+' 件';
  document.querySelector('.collection-heading').textContent=stamps===4?'散货账已结清':status;
  tasks.querySelector('.task-count').textContent=found.length+' / '+targets.length;
  tasks.querySelector('.task-finds').replaceChildren(...found.map(n=>billItem(illustration(n),n)));
  const localProgress = '散货已归还 '+handedIn+'/'+targets.length+' 件';
  const wineProgress = delivered.has('黄酒') ? '已交付' : made.has('黄酒') ? '待交付' : '待制作';
  tasks.querySelector('.task-progress').textContent = taskTitle+' · '+(localTasks
    ? (currentRoom === 'tea' ? '黄酒'+wineProgress+' · ' : '')+localProgress
    : requirement(chapter));
  for(const [key,room] of Object.entries(rooms)) {
    if (room.marker) {
      const locked = !roomOpen(key);
      room.marker.classList.toggle('locked-yard',locked);
      room.marker.setAttribute('aria-label',locked ? room.marker.dataset.name+'，尚未解锁' : '进入'+room.marker.dataset.name);
    }
    const visible=room.goods.filter(item=>available(item.name));
    const isTaskItem = item => placements[item.name][0] === chapter && (!localTasks || key === currentRoom) && !item.found();
    room.clue.hidden = !room.goods.some(isTaskItem);
    for(const item of room.goods) {
      const active=available(item.name);
      item.taskCard.hidden = !isTaskItem(item);
      if(!item.slot) continue;
      item.slot.hidden=!active;
      item.pickup.hidden=!active;
      item.row.hidden = !item.found();
      const used=chapters.some(ch=>ch.steps.some(([product,parts])=>made.has(product)&&parts.includes(item.name)));
      const state=returned.has(item.name)?'已还':item.found()?(toyParts.includes(item.name)?'留作童玩套装':looseNames.includes(item.name)?'待还':used?'已用':'已得'):'待寻';
      item.state.textContent=item.row.dataset.state=state;
    }
    room.tray?.style.setProperty('--columns',Math.max(1,visible.filter(i=>i.slot).length));
  }
  const coins=[...returned].filter(n=>!toyParts.includes(n)).length*3;
  document.querySelector('.balance').textContent=coins;
  ledger.querySelector('.purse').textContent='钱袋 '+coins+' 文 · 货郎印 '+stamps+' 枚 · 散货已还 '+returned.size+'/21';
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
    row.append(illustration('围巾').cloneNode(), '双色布', node('small', delivered.has('双色布') ? '已交付' : '待交付'));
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
    row.append(illustration('蒲扇').cloneNode(),'竹扇',node('small','已制成'));
    stock.append(row);
  }
  if(made.has(cakeName)){
    const row=node('li',cakeName+' · '+cakeShape);
    row.append(node('small',delivered.has(cakeName)?'已交付':'待交付'));
    stock.append(row);
  }
  refreshFlowers();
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
  seekVendor.hidden=delivery.hidden=!pending.length && (!made.has(c.product)||delivered.has(c.product));
  renderBill();
}
for(const [i,c] of chapters.entries()) action(orderTabs,c.title,()=>{viewed=i;renderBill()});
const clothTab = action(orderTabs, '古法织布', () => {
  viewed = 'cloth';
  renderBill();
});
const fanTab = action(orderTabs,'巧制竹扇',()=>{ viewed='fan'; renderBill(); });
const cakeName = '春宴花糕';
const flowers = new Set(blossoms.map(b=>b[0]).filter(n=>saved?.flowers?.includes(n)));
let cakeShape = saved?.cakeShape || '';
const cakeTab = action(orderTabs,'春宴雅集',()=>{viewed='cake';renderBill()});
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
    flowers.add(name);
    refreshTasks();
    if(flowers.size===blossoms.length) showCakeBill();
  });
  b.className='spring-flower';
  b.setAttribute('aria-label','采'+name);
  b.style.cssText='position:absolute;pointer-events:auto;cursor:pointer;transform:translate(-50%,-50%);border:0;background:none;padding:0;width:clamp(54px,8.6vh,88px);filter:drop-shadow(0 1px 1px #54391933);left:'+x+'%;top:'+y+'%';
  b.innerHTML=blossomArt(i);
  return b;
});
function refreshFlowers(){
  flowerButtons.forEach((b,i)=>b.hidden=flowers.has(blossoms[i][0]));
  if(currentRoom!=='springBanquet') return;
  const count=flowers.size+' / '+blossoms.length;
  const status=delivered.has(cakeName)?'已交付':made.has(cakeName)?'待交付':flowers.size===blossoms.length?'可制糕':'采花 '+count;
  document.querySelector('.collection-heading').textContent=cakeName+' · '+status;
  tasks.querySelector('.task-count').textContent=count;
  tasks.querySelector('.task-progress').textContent='春宴雅集 · '+status;
  tasks.querySelector('.task-finds').replaceChildren(...[...flowers].map(n=>node('span',n+' ')));
  const tray=rooms.springBanquet.tray;
  tray.style.setProperty('--columns',5);
  tray.replaceChildren(...blossoms.map(([name],i)=>{
    const li=node('li','');
    li.style.cssText='text-align:center;font-size:14px;white-space:nowrap';
    li.innerHTML='<div style="width:30px;margin:auto;opacity:'+(flowers.has(name)?1:.35)+'">'+blossomArt(i)+'</div>'+name;
    return li;
  }));
}
function renderCakeBill(){
  for(const tab of orderTabs.children)tab.setAttribute('aria-pressed',String(tab===cakeTab));
  orderBody.replaceChildren(node('h3',cakeName));
  if(made.has(cakeName)){
    orderBody.append(node('p',cakeShape+'花糕 · '+(delivered.has(cakeName)?'已送上春宴':'花纹初现，正好上席。')));
    if(!delivered.has(cakeName))action(orderBody,'送上春宴',()=>{delivered.add(cakeName);refreshTasks()});
  }
  orderBody.append(node('p','采齐五色花，捣花拌粉，入木模压出一枚花糕。'));
  const strip=node('div','');
  strip.style.cssText='display:flex;text-align:center;gap:4px;margin:14px 0';
  blossoms.forEach(([name,,,hint],i)=>{
    const item=node('div','');
    item.style.flex='1';
    item.innerHTML=blossomArt(i)+name+'<br><small>'+(flowers.has(name)?'已采':hint)+'</small>';
    strip.append(item);
  });
  orderBody.append(strip);
  if(currentRoom!=='springBanquet'||roomView!=='main')orderBody.append(node('p','请到春宴雅集的庭中采花制糕。'));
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
for(const selector of ['.order-link','.master-talk']) document.querySelector(selector).onclick=()=>{
  if(currentRoom==='springBanquet')return showCakeBill();
  if (currentRoom === 'bamboo') return openFanBill();
  stopInertia(); viewed=currentRoom === 'embroidery' ? 'cloth' : roomChapter();  renderBill(); orderDialog.showModal();
};
delivery.onclick=()=>{
  const product=chapters[level()].product;
  if (!pendingLoose().length || !made.has(product) || delivered.has(product)) return settle();
  const dialog=document.querySelector('.handover');
  dialog.querySelector('.handover-product').textContent='交'+product;
  dialog.showModal();
};
document.querySelector('.handover').addEventListener('click',event=>{
  const kind=event.target.dataset.give;
  if (!kind) return;
  event.currentTarget.close();
  settle(kind);
});
frameGood.onclick=()=>{frameGood.hidden=true;refreshTasks()};
document.querySelector('.tea-waiter').addEventListener('click',()=>{
  if(level()!==3) return;
  teaPass=true;
  document.querySelector('.dialogue-text').textContent=roomOpen('bamboo') ? '循街到竹作工坊，那里还有散落的竹木玩具。' : '交付黄酒、归还茶铺四件散货后，便可前往竹作工坊。酒曲在茶铺右侧门外的长凳上。';
  refreshTasks();
});
function restoreProgress(data) {
  if (data.found.includes('提线木偶')) {
    data.found.push('木偶','提线');
    made.add('提线木偶');
  }
  for(const name of data.found) {
    const item=allItems.get(name);
    if(!item) continue;
    if(item.slot){ item.slot.classList.add('collected');item.pickup.remove(); }
    else frameGood.hidden=true;
  }
  scene.classList.add('started','pan-right','collecting','collection-view','exploring');
  const cart = scene.querySelector('.cart');
  cart.src = 'assets/cutouts/02-cart.webp';
  cart.classList.add('toppled','cart-transition','visible');
  cart.style.animationDelay = '-3s';
  start.disabled = true;
  camera.style.transition = 'none';
  panRatio = Number.isFinite(data.pan) ? data.pan : -1.6;
  camera.style.transform = 'translate3d('+panRatio*scene.clientWidth+'px,0,0)';
  document.querySelector('.collection-panel').hidden = false;
  document.querySelector('.dispatch').hidden = false;
  marker.hidden = teaMarker.hidden = false;
  positionHouse();
  refreshTasks();

  const music = document.getElementById('background-music');
  music.play().catch(() => document.addEventListener('click', () => music.play().catch(console.warn), {once:true}));
}
function writeProgress() {
  if(!scene.classList.contains('collecting')) return;
  const snapshot={version:2,seed:layoutSeed,room:currentRoom,pan:panRatio,stamps,teaPass,
    flowers:[...flowers],cakeShape,leafImage,found:[...allItems.values()].filter(i=>i.found()).map(i=>i.name),made:[...made],
    delivered:[...delivered],returned:[...returned]};
  try {localStorage.setItem(saveKey,JSON.stringify(snapshot))} catch(error){console.warn('无法保存游戏进度',error)}
}
async function initializeCampaign(){
  if(saved){
    restoreProgress(saved);
    if(saved.room!=='street' && rooms[saved.room] && roomOpen(saved.room)) await enterRoom(saved.room);
  } else refreshTasks();
  saveProgress=writeProgress;
  window.addEventListener('pagehide',writeProgress);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)writeProgress()});
}
initializeCampaign();
