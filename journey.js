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
    panel.classList.remove('tasks','more');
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
    const [, ,x,y]=placements[n],clue='方位 · '+place+'画面'+(x<.34?'左':x>.66?'右':'中')+(y<.34?'上部':y>.66?'下部':'部')+'，从左约 '+Math.round(x*100)+'%，从上约 '+Math.round(y*100)+'%。';
    data.clues??=[];
    if(data.clues.includes(n))create(p,'p',clue);
    else if(!has(n)){
      const buy=btn(p,'解锁方位 · 1 文',()=>{
        if(data.clues.includes(n)||!api.spend('寻物线索 · '+n,1))return;
        data.clues.push(n);refreshTasks();buy.replaceWith(node('p',clue));
      });
      buy.disabled=api.balance()<1;
    }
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
  function updateScrollHint(){
    panel.classList.toggle('more',panel.classList.contains('tasks') &&
      panel.scrollHeight-panel.clientHeight-panel.scrollTop>3);
  }
  panel.addEventListener('scroll',updateScrollHint);
  const taskResize=new ResizeObserver(updateScrollHint);
  taskResize.observe(panel);
  function tasksPage(tab=level()===finalChapter?'总账':'主线'){
    const i=level(),c=chapters[i],p=sheet(tab==='总账'?'临溪镇寻物总账':chapterName(i));
    p.classList.add('tasks');
    requestAnimationFrame(updateScrollHint);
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
          entry('番外','古法织布','双色布',()=>bill('cloth'));
        if(chapterEntrances[index]==='tea')
          entry(ch.title,'一叶留青','茶叶拓笺',()=>{close();openWeave('茶叶拓笺')});
      });
      return;
    }
    create(p,'h3',completedChapters.has(c.product)?'本章委托已完成':'陆阿翁的委托');
    create(p,'p','主线归还　'+count(i)+'/'+c.quota+(i===finalChapter?' · 全镇总账':c.quota===c.loose.length?' · 全部归还':' · 任意即可'));
    if(i<finalChapter)create(p,'p','本章达标即可前行。第七章须归还全镇 '+campaignGoods.length+' 件散货，可在总账查看遗漏。','questTip');
    cards(p,c.loose);
    if(count(i)>=c.quota&&c.loose.some(n=>!returned.has(n)))create(p,'p','剩余散货可稍后补齐，终章需全部归还');
    if(pendingLoose().length||pendingProduct())btn(p,'去找货郎',vendor,'active');
    create(p,'h3','制作并交付'+c.product+(delivered.has(c.product)?' · 已交':''));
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
  // Keep independent milestones so an early visit still counts after a reload.
  const lesson=data.lesson??={swiped:data.guide>=2,bag:data.guide>=3,order:data.guide>=3,skipped:data.guide===4};
  const seen=n=>has(n)||returned.has(n);
  function teaching(){
    if(lesson.skipped||completedChapters.has('纸灯'))return null;
    const first=chapters[0],enough=first.loose.filter(seen).length>=first.quota;
    const paper=made.has('纸灯')||delivered.has('纸灯');
    const find=(item,text)=>({item,key:placements[item][1],text,label:'寻找'+item});
    if(!enough&&!seen('小铜铃')&&!paper)return find('小铜铃','咦，石板路上似乎有件东西。');
    if(!lesson.swiped&&!enough&&!paper)return {key:'street',label:'左右滑动',text:'沿街走走，瞧瞧还有什么遗落之物。',swipe:true};
    if(!enough&&!seen('蒲扇')&&!paper)return find('蒲扇','这把蒲扇，也像是陆阿翁的。');
    if(!lesson.bag&&!paper)return {label:'打开行囊',text:'寻回的物件，都收在行囊里了。',control:'.open-ledger'};
    if(!lesson.order&&!paper)return {label:'查看货单',text:'老汉的货单上，还缺一盏纸灯。',control:'.order-link',run:()=>bill(0)};
    if(!paper){
      if(!has('灯架'))return find('灯架','糊灯先得有个架子。沿街找找灯架吧。');
      if(!has('宣纸'))return find('宣纸',currentRoom==='bookshop'?'瞧瞧书桌旁，有没有一张宣纸？':'听说书坊里有糊灯用的宣纸。');
      return {key:'bookshop',label:'制作纸灯',text:'灯架已备，覆上宣纸便成了。',run:()=>go('bookshop',()=>bill(0))};
    }
    if(!enough){
      const item=['毛笔','荷花灯','蒲扇','小铜铃'].find(n=>!seen(n));
      return find(item,'还差'+(first.quota-first.loose.filter(seen).length)+'件散货，找找'+item+'吧。');
    }
    return {key:'street',label:'找陆阿翁交付',text:'快将寻回的物件送还陆阿翁吧。',run:vendor};
  }
  function markLesson(key){
    if(lesson[key]||lesson.skipped||completedChapters.has('纸灯'))return;
    lesson[key]=true;update();saveProgress();
  }
  const visits=new MutationObserver(()=>{
    if(ledger.open)markLesson('bag');
    if($('.long-order').open)markLesson('order');
  });
  for(const el of [ledger,$('.long-order')])visits.observe(el,{attributes:true,attributeFilter:['open']});
  let highlighted;
  function tutorial(){
    guide.hidden=true;
    highlighted?.classList.remove('glint');
    highlighted=null;
    if(scene.classList.contains('night')||!scene.classList.contains('collecting'))return;
    const t=teaching();
    if(!t)return;
    guide.replaceChildren();guide.hidden=false;
    create(guide,'span',t.text);
    const away=t.key&&(currentRoom!==t.key||roomView!=='main');
    if(away){
      btn(guide,'前往'+rooms[t.key].name,()=>go(t.key));
      if(currentRoom==='street')highlighted=rooms[t.key].marker;
    }else if(t.swipe)create(guide,'b','☜　☞','swipe');
    else if(t.control)highlighted=$(t.control);
    else if(['小铜铃','蒲扇'].includes(t.item))highlighted=allItems.get(t.item)?.pickup;
    else if(t.run)btn(guide,t.label,t.run);
    highlighted?.classList.add('glint');
    btn(guide,'跳过引导',()=>markLesson('skipped'),'skipLesson');
  }
  const tracker=create(scene,'aside','','questTracker');
  tracker.setAttribute('aria-label','迷你任务卷轴');
  new ResizeObserver(([entry])=>{
    tracker.style.setProperty('--trayHeight',entry.target.offsetHeight+'px');
  }).observe($('.collection-panel'));
  tracker.addEventListener('pointerdown',event=>event.stopPropagation());
  const heading=create(tracker,'div','','scrollTitle');
  const title=btn(heading,'',()=>tasksPage('主线'));
  const toggle=btn(heading,'',()=>{
    data.trackerFolded=!data.trackerFolded;updateTracker();saveProgress();
  },'foldQuest');
  const details=create(tracker,'div');
  details.id='questDetails';details.setAttribute('aria-live','polite');
  toggle.setAttribute('aria-controls',details.id);

  function objective(){
    const lessonStep=teaching();
    if(lessonStep)return lessonStep;
    const i=level(),c=chapters[i],key=chapterEntrances[i];
    const find=item=>({item,key:placements[item]?.[1]||key,label:'寻找'+item});
    const craft=(label,place=key)=>({key:place,label,run:()=>go(place,()=>bill(i))});
    if(completedChapters.has(c.product))return {label:'全镇散货已归还',run:()=>tasksPage('总账')};
    if(!delivered.has(c.product)){
      if(c.workshop==='pottery'){
        const s=pottery.state,missing=['瓷土','清水'].find(n=>!s.materials.includes(n));
        if(!s.step&&missing)return find(missing);
        return craft(['选择器形','揉泥','拉坯','刻纹','施釉','烧窑','查看成瓷','取出瓷器','带往春宴','完成插花','前往春宴','摆放瓷器'][s.step],s.step>=9?'springBanquet':key);
      }
      if(made.has(c.product))return c.localDelivery?craft('送花糕上春宴'):{key:'street',label:'交付'+c.product,run:vendor};
      if(c.workshop==='fan')return craft('制作竹扇');
      if(c.workshop==='cake'){
        const flower=blossoms.find(([n])=>!flowers.has(n));
        return flower?{key,item:flower[0],label:'采摘'+flower[0]}:craft('制作春宴花糕');
      }
      const step=c.steps.find(([name])=>!made.has(name));
      if(step){
        const missing=step[1].find(n=>!has(n));
        return missing?find(missing):craft('制作'+step[0]);
      }
    }
    const remaining=(i===finalChapter?campaignGoods:c.loose).filter(n=>!returned.has(n));
    if(remaining.some(has))return {key:'street',label:'归还散货',run:vendor};
    return remaining.length?find(remaining[0]):{label:'查看总账',run:()=>tasksPage('总账')};
  }
  function follow(t){
    if(t.run)return t.run();
    if(t.control)return $(t.control).click();
    if(t.key&&(currentRoom!==t.key||roomView!=='main'))return go(t.key);
    if(t.item&&placements[t.item])return detail(t.item);
    if(t.item)return toast('在'+rooms[t.key].name+'寻找'+t.item+'，留意街坊的提示。');
    if(t.swipe)return toast('按住街景，向左或向右滑动。');
    tasksPage('主线');
  }
  function updateTracker(){
    const i=level(),c=chapters[i],folded=!!data.trackerFolded;
    const done=completedChapters.has(c.product),t=objective();
    title.textContent=done?'七章已完成':chapterName(i);
    title.setAttribute('aria-label',title.textContent+'，查看完整任务');
    toggle.setAttribute('aria-expanded',String(!folded));
    toggle.title=folded?'展开任务卷轴':'收起任务卷轴';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.textContent=folded?'展':'收';
    details.hidden=folded;details.replaceChildren();
    const summary=btn(details,'',()=>tasksPage('主线'),'questSummary');
    create(summary,'span',(i===finalChapter?'总账归还':'归还散货')+'　'+count(i)+'/'+c.quota);
    for(const [name] of c.steps.length?c.steps:[[c.product]]){
      const complete=made.has(name)||delivered.has(name)||(c.workshop==='pottery'&&pottery.state.step>=6);
      create(summary,'span',(complete?'✓ ':'○ ')+'制作'+(name==='一泥成器'?'瓷器':name),complete?'checked':'');
    }
    const next=btn(details,'',()=>follow(t),'questNext');
    create(next,'span',done?t.label:'下一步 · '+t.label);
    const away=t.key&&(currentRoom!==t.key||roomView!=='main');
    create(next,'small',away?'前往'+rooms[t.key].name+' →':t.item?'查看线索 →':done?'查看总账 →':t.swipe?'沿街走走':'前往 →');
  }
  function update(){
    if(!scene.classList.contains('collecting'))return;
    tutorial();updateTracker();api.decorate?.();
  }
  function pick(n){
    refreshTasks();api.sound?.(n==='小铜铃'?1250:740);
    toast('获得'+n+(chapters[0].loose.includes(n)?' · 散货收集 '+chapters[0].loose.filter(name=>has(name)||returned.has(name)).length+'/'+chapters[0].loose.length:''));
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
    objective,
    restartGuide(){Object.assign(lesson,{skipped:false,swiped:false,bag:false,order:false});update();saveProgress()},
    moved(){
      if(currentRoom!=='street'||lesson.swiped||lesson.skipped)return;
      markLesson('swiped');
      setTimeout(()=>{if(currentRoom==='street'&&teaching()?.item==='蒲扇')focus(allItems.get('蒲扇').pickup)},380);
    },
    balance:()=>[...returned].filter(n=>!toyParts.includes(n)).length*3,
    craft:n=>toast(n+'制成'),handover:()=>delivery.click(),init(){},resume(){if(saved)update()},
    ui:{$,create,btn,sheet,picture,toast,close,focus,go,bill,detail,chapterName,count,panel}};
  return api;
})();
