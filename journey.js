// Shared travel, task and collection UI. Keep the original v2 save envelope.
const journey=(()=>{
  const data={guide:saved?4:0,positions:{},spent:0,awards:{},owned:[],worn:[],works:{},minutes:0,volume:.65,music:true,sound:true,...saved?.journey};
  const $=s=>document.querySelector(s);
  const create=(parent,tag,text='',cls='')=>{
    const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.append(el);return el;
  };
  const btn=(parent,label,fn,cls='')=>{
    const b=create(parent,'button',label,cls);b.type='button';b.onclick=fn;return b;
  };
  const panel=create(document.body,'dialog','','travel');
  const skip=btn(document.body,'跳过',()=>{
    api.skipped=true;skip.remove();
    document.querySelectorAll('.goods-fly').forEach(el=>el.remove());
    windAudio.pause();openingAudio.pause();
    const bg=$('#background-music');bg.muted=!data.music;bg.play().catch(()=>{});
    scroll.classList.add('open','ready');scroll.setAttribute('aria-hidden','false');
  },'introSkip');
  skip.hidden=true;
  const note=create(document.body,'div','','journeyNote');
  note.setAttribute('role','status');
  const guide=create(document.body,'aside','','guide');
  guide.hidden=note.hidden=true;
  let timer;
  function toast(text){
    clearTimeout(timer);note.hidden=true;
    const modal=document.querySelector('dialog[open].travel');
    if(modal){
      const feedback=modal.querySelector('.feedback')||create(modal.querySelector('header'),'small','','feedback');
      feedback.textContent=text;
      timer=setTimeout(()=>feedback.remove(),2400);return;
    }
    note.textContent=text;note.hidden=false;
    timer=setTimeout(()=>note.hidden=true,2600);
  }
  function close(){document.querySelectorAll('dialog[open]').forEach(d=>d.close())}
  function sheet(title){
    stopInertia();panel.replaceChildren();
    const head=create(panel,'header');
    create(head,'h2',title);btn(head,'合上',()=>panel.close());
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    return panel;
  }
  function picture(parent,name){
    const img=illustration(name).cloneNode();
    img.removeAttribute('class');img.removeAttribute('hidden');img.removeAttribute('style');
    if(img.dataset.src)img.src=img.dataset.src;
    img.alt=name;parent.append(img);return img;
  }
  const chapterName=i=>'第'+'一二三四五六七'[i]+'章 · '+chapters[i].title;
  const count=i=>i===finalChapter?campaignReturns():Math.min(chapters[i].quota,chapters[i].loose.filter(n=>returned.has(n)).length);
  function focus(el){
    if(!el||!el.isConnected)return;
    stopInertia();
    const w=scene.clientWidth,street=currentRoom==='street',tea=currentRoom==='tea';
    const target=street?camera:$(tea?'.tea-shop':'.courtyard');
    const bounds=street?backgroundBounds():{left:0,width:target.getBoundingClientRect().width};
    const rect=el.getBoundingClientRect(),x=new DOMMatrixReadOnly(getComputedStyle(target).transform).m41;
    const dest=Math.min(-bounds.left,Math.max(w-bounds.left-bounds.width,x+scene.getBoundingClientRect().left+w/2-rect.left-rect.width/2));
    const layers=street?[target]:[target,tea?$('.tea-people'):courtyardItems];
    layers.forEach(l=>l.style.transition=data.reduce?'none':'transform .45s ease');
    applyPan({target,viewport:w,inCourtyard:!street,inTea:tea},dest);
    setTimeout(()=>layers.forEach(l=>l.style.transition='none'),470);
  }
  async function go(key,cb){
    if(changingRoom)return;
    if(scene.classList.contains('night')){close();toast('请先切回日景');return}
    close();stopInertia();
    if(currentRoom!=='street'&&(currentRoom!==key||roomView!=='main'))await returnToStreet();
    if(currentRoom!==key)await enterRoom(key);
    if(currentRoom!==key)return toast('画卷未能展开，请重试');
    cb?.();saveProgress();
  }
  function vendor(){go('street',()=>{focus($('.master-talk'));api.handover()})}
  function bill(i){close();viewed=i;renderBill();orderDialog.showModal();orderDialog.scrollTop=0}
  function detail(n){
    if(!placements[n])return bill(1);
    const [,key,,,hint]=placements[n],place=rooms[key].name;
    const p=sheet(n);picture(p,n);
    const usage=chapters.flatMap(c=>c.steps).find(([,parts])=>parts.includes(n));
    create(p,'p',usage?'手作材料 · 用于'+usage[0]:'陆阿翁散落的货物 · 寻回后可交还');
    create(p,'p','遗落地点 · '+place);
    btn(p,'前往'+place,()=>go(key));
    btn(p,'查看线索',e=>e.currentTarget.replaceWith(node('p',hint)));
    api.hint?.(p,n,key);
  }
  function cards(parent,names){
    const grid=create(parent,'div','','findGrid');
    for(const n of names){
      const done=returned.has(n),found=has(n),toy=toyParts.includes(n);
      const b=btn(grid,'',()=>done?toast(n+'已还给陆阿翁'):toy&&(found||!placements[n])?bill(1):found?vendor():detail(n),found?'':'unseen');
      picture(b,n);create(b,'span',n);
      create(b,'small',done?'已还':found?toy?'✓ 随套装':'✓ 待归还':placements[n]?rooms[placements[n][1]].name:'待制作',done?'seal':'');
    }
  }
  function tasksPage(tab=level()===finalChapter?'总账':'主线'){
    const i=level(),c=chapters[i],p=sheet(tab==='总账'?'临溪镇寻物总账':chapterName(i));
    const nav=create(p,'nav');
    for(const t of ['主线','总账','货单'])btn(nav,t,()=>tasksPage(t),t===tab?'active':'');
    if(tab==='总账'){
      create(p,'h3','散货归还 · '+campaignReturns()+'/'+campaignGoods.length);
      if(campaignReturns()===campaignGoods.length-1)create(p,'p','货担总算快要齐整了，只差最后一件。小友，再帮老汉寻一寻吧。');
      const left=campaignGoods.filter(n=>!returned.has(n));
      if(left.length)cards(p,left);
      else create(p,'p','散货已结清 · '+requirement(finalChapter));
      chapters.forEach((ch,j)=>{
        const d=create(p,'details'),total=ch.loose.filter(n=>returned.has(n)).length;
        create(d,'summary',chapterName(j)+'　'+total+'/'+ch.loose.length+(total===ch.loose.length?' ✓':''));
        cards(d,ch.loose);
      });
      if(pendingLoose().length||pendingProduct())btn(p,'去找货郎',vendor,'active');
      btn(p,'查看主线',()=>tasksPage('主线'));return;
    }
    if(tab==='货单'){
      const list=create(p,'div','','craftList');
      function entry(place,name,product,open){
        const row=btn(list,'',open);
        const icon=create(row,'span','','slipIcon');
        const defaults={'双色布':'scarf.webp','竹扇':'palm-fan-generated.webp','一泥成器':'celadon.png','春宴花糕':'cake-plate.png','茶叶拓笺':'tea-leaves-generated.webp'};
        const vessel=product==='一泥成器'?pottery.state.collection.at(-1):null;
        const work=vessel||Object.values(data.works[product]||{}).at(-1);
        const img=defaults[product]?create(icon,'img'):picture(icon,product);
        if(defaults[product])img.src=work?.image||'assets/cutouts/'+defaults[product];
        img.alt='';
        const copy=create(row,'span','','slipCopy');
        create(copy,'span',name);
        create(copy,'small',place);
        const state=delivered.has(product)?'已交付':made.has(product)||vessel?'已制成':'待制作';
        const stub=create(row,'span','','slipStub');
        create(stub,'small',state,'slipStamp');
        create(stub,'span','陸','slipChop').setAttribute('aria-hidden','true');
        row.dataset.state=state;
      }
      const ticketNames={'纸灯':'纸灯烟火','黄酒':'一坛酒香'};
      chapters.forEach((ch,index)=>{
        entry(ch.title,ch.workshop==='fan'?'巧制竹扇':(ticketNames[ch.product]||ch.product),ch.product,()=>bill(index));
        if(chapterEntrances[index]==='embroidery')
          entry(ch.title,'古法织布','双色布',()=>bill('cloth'));
        if(chapterEntrances[index]==='tea')
          entry(ch.title,'一叶留青','茶叶拓笺',()=>{close();openWeave('茶叶拓笺')});
      });
      return;
    }
    create(p,'h3',completedChapters.has(c.product)?'本章委托已完成':'陆阿翁的委托');
    create(p,'p','一、归还散货　'+count(i)+'/'+c.quota+(i===finalChapter?' · 全镇总账':c.quota===c.loose.length?' · 全部归还':' · 任意即可'));
    cards(p,c.loose);
    if(count(i)>=c.quota&&c.loose.some(n=>!returned.has(n)))create(p,'p','尚有散货遗落，可稍后寻回');
    if(pendingLoose().length||pendingProduct())btn(p,'去找货郎',vendor,'active');
    create(p,'h3','二、制作并交付'+c.product+(delivered.has(c.product)?' · 已交':''));
    if(i===1)create(p,'p','面具与提线木偶用于童玩套装，交付套装后自动计入归还进度。');
    for(const [name,parts] of c.steps){
      create(p,'p',parts.map(n=>n+(has(n)?'✓':'')).join(' ＋ ')+' → '+name+(made.has(name)?' ✓':''));
      if(!made.has(name))recipe(p,i,name,parts);
    }
    if(c.workshop&&!delivered.has(c.product)){
      const tips={fan:'编好竹扇，带回街上交给陆阿翁。',pottery:'制好瓷器后交付，或带到春宴摆放。',cake:'采齐三种花，制成花糕后送上春宴。'};
      create(p,'p',tips[c.workshop]);
      btn(p,'查看'+c.title+'货单',()=>bill(i),'active');
    }
    create(p,'p','完成奖励 · 货郎印一枚'+(i<finalChapter?'　下一站 '+chapters[i+1].title:'　货担重整'));
  }
  function recipe(parent,i,name,parts){
    const missing=parts.filter(n=>!has(n)),key=chapterEntrances[i];
    const here=currentRoom===key&&roomView==='main';
    btn(parent,missing.length?'寻找材料 · '+name:here?'开始制作 · '+name:'前往'+rooms[key].name+'制作',()=>{
      if(made.has(name))return;
      if(missing.length){
        const p=sheet(name+' · 尚缺');
        missing.forEach(n=>btn(p,n+' · '+(placements[n]?rooms[placements[n][1]].name:'先行制作'),()=>placements[n]?detail(n):bill(i)));
        return;
      }
      if(!here)return go(key,()=>bill(i));
      made.add(name);refreshTasks();api.craft(name,parts);
    },missing.length?'ledger-close':'ledger-close readyMake');
  }
  function remember(){
    if(currentRoom==='street'||changingRoom)return;
    data.positions[roomView==='main'?currentRoom:roomView]=roomAnchor;
  }
  function tutorial(){
    guide.hidden=true;
    const bell=allItems.get('小铜铃').pickup,book=rooms.bookshop.marker;
    bell.classList.remove('glint');book.classList.remove('glint');
    if(scene.classList.contains('night')||data.guide>=4||!scene.classList.contains('collecting'))return;
    if(has('灯架')&&has('宣纸'))data.guide=3;
    if(made.has('纸灯')){data.guide=4;return}
    if(currentRoom==='bookshop'&&data.guide===2)data.guide=2.5;
    if(data.guide===2.5||currentRoom!=='street'&&data.guide!==3)return;
    guide.replaceChildren();guide.hidden=false;
    const texts=['咦，石板路上似乎有件东西。','左右滑动，沿街寻物。','书坊里似乎也有散落的货物。','材料已齐，可以去书坊糊灯了。'];
    create(guide,'span',texts[data.guide]);
    if(data.guide===0){bell.classList.add('glint');guide.classList.add('firstStep')}else guide.classList.remove('firstStep');
    if(data.guide===1)create(guide,'b','☜　☞','swipe');
    if(data.guide===2){book.classList.add('glint');btn(guide,'进书坊',()=>go('bookshop'))}
    const finish=()=>{data.guide=4;tutorial();saveProgress()};
    if(data.guide===3)btn(guide,'前往制作',()=>{finish();go('bookshop',()=>bill(0))});
    btn(guide,data.guide===3?'稍后再说':'跳过引导',finish);
  }
  function update(){
    if(!scene.classList.contains('collecting'))return;
    tutorial();api.decorate?.();
  }
  function pick(n){
    if(n==='小铜铃'&&data.guide===0)data.guide=1;
    refreshTasks();api.sound?.(n==='小铜铃'?1250:740);
    toast('获得'+n+(chapters[0].loose.includes(n)?' · 散货 '+Math.min(3,chapters[0].loose.filter(has).length)+'/3':''));
    api.progress?.();
  }
  const api={data,skip,opening(){
      setTimeout(()=>skip.hidden=false,2000);
      setTimeout(()=>{if(skip.isConnected&&!scene.classList.contains('collecting'))skip.click()},8500);
    },tasks:tasksPage,recipe,vendor,remember,update,pick,
    begin(){
      refreshTasks();camera.style.transition='none';focus(allItems.get('小铜铃').pickup);saveProgress();
      setTimeout(()=>{if(currentRoom==='street'){const bg=backgroundBounds();api.directions?.('street',bg.left+panRatio*scene.clientWidth,bg.width)}},500);
    },
    moved(){if(data.guide===1&&currentRoom==='street'){data.guide=2;tutorial();saveProgress();setTimeout(()=>{if(data.guide===2&&currentRoom==='street')focus(rooms.bookshop.marker)},380)}},
    balance:()=>[...returned].filter(n=>!toyParts.includes(n)).length*3,
    craft:n=>toast(n+'制成'),handover:()=>delivery.click(),init(){},resume(){if(saved)update()},
    ui:{$,create,btn,sheet,picture,toast,close,focus,go,bill,detail,chapterName,count,panel}};
  return api;
})();
