(function(j){
 const {data:d,ui:{$,create,btn,sheet,picture,toast,close,focus,go,bill,detail,chapterName,count,panel}}=j;
 const earned=()=>Object.values(d.awards).reduce((a,b)=>a+b,0);
 j.balance=()=>earned()-d.spent;
 let audio,quiet=true,last=Date.now(),dismissed=false,room='',prompted=false;
 j.sound=(freq=600,length=.32)=>{
   if(!d.sound||!window.AudioContext)return;
   try{
     audio??=new AudioContext();audio.resume().catch(()=>{});
     const t=audio.currentTime;
     for(const multiple of [1,2.04]){
       const o=audio.createOscillator(),g=audio.createGain();
       o.frequency.value=freq*multiple;g.gain.value=.12*d.volume/multiple;
       g.gain.exponentialRampToValueAtTime(.0001,t+length);
       o.connect(g).connect(audio.destination);o.start();o.stop(t+length);
     }
   }catch{}
 };
 function coin(amount){
   const el=create(document.body,'b','+'+amount+' 文','coinFly');
   const to=$('.wallet').getBoundingClientRect();
   el.animate([{left:'46%',top:'52%'},{left:to.left+'px',top:to.top+'px'}],{duration:d.reduce?1:800,easing:'ease-in'}).finished.then(()=>el.remove());
   j.sound(890);
 }
 j.award=(key,value)=>{
   if(Object.hasOwn(d.awards,key))return 0;
   d.awards[key]=value;return value;
 };
 j.rewards=()=>{
   const before=earned();
   for(const n of returned)if(looseNames.includes(n)&&!toyParts.includes(n))j.award('归还'+n,3);
   chapters.forEach((c,i)=>{
     if(!c.workshop&&made.has(c.product))j.award('初制'+c.product,i?10:5);
     if(c.loose.every(n=>returned.has(n)))j.award(c.title+'全收集',5);
   });
   for(const n of ['竹扇','双色布','茶叶拓笺',cakeName])if(made.has(n))j.award('雅趣·'+n,5);
   if(completedChapters.size===chapters.length)j.award('货担重整',20);
   j.cartRewards();
   if(!quiet&&earned()>before)coin(earned()-before);
   quiet=false;
 };
 j.wallet=()=>{
   const p=sheet('陆家钱袋');
   create(p,'h3','现有 '+j.balance()+' 文');
   create(p,'p','累计获得 '+earned()+' 文　用去 '+d.spent+' 文');
   j.shop?.(p);
   create(p,'h3','近日进账');
   const rows=Object.entries(d.awards).reverse();
   if(!rows.length)create(p,'p','每归还一件普通散货可得三文。');
   rows.slice(0,10).forEach(([label,n])=>create(p,'p',label+'　+'+n+' 文'));
 };
 j.progress=()=>{last=Date.now();prompted=false;$('.open-tasks').classList.remove('glint')};
 j.hint=(p,n,key)=>{
   const free=()=>!d.hinted||j.balance()<3&&Date.now()>=d.freeAt;
   const b=btn(p,'',async()=>{
     if(has(n))return;
     const cost=free()?0:3;
     if(j.balance()<cost)return;
     await go(key,()=>{
       const el=n==='灯架'?frameGood:allItems.get(n).pickup;
       if(!el?.isConnected||has(n))return;
       d.hinted=true;d.freeAt=Date.now()+60000;d.spent+=cost;
       focus(el);el.classList.add('glint');
       setTimeout(()=>el.classList.remove('glint'),3500);
       refreshTasks();j.progress();
     });
   });
   const tick=()=>{
     if(!b.isConnected||!panel.open)return;
     const wait=Math.max(0,Math.ceil((d.freeAt-Date.now())/1000));
     b.disabled=!free()&&j.balance()<3;
     b.textContent=b.disabled?'再等 '+wait+' 秒可免费寻物':'精准寻物 · '+(free()?'免费':'3 文');
     if(b.disabled)setTimeout(tick,1000);
   };tick();
 };
 setInterval(()=>{
   if(document.hidden||!scene.classList.contains('collecting')||document.querySelector('dialog[open]')||scene.classList.contains('night'))return;
   const missing=rooms[currentRoom].goods.filter(i=>!i.found());
   if(!missing.length||dismissed)return;
   const elapsed=Date.now()-last;
   if(elapsed>60000)$('.open-tasks').classList.add('glint');
   if(elapsed>120000&&!prompted){
     prompted=true;const p=sheet('可要寻物线索？');
     btn(p,'看看线索',()=>detail(missing[0].name));
     btn(p,'自行寻找',()=>{dismissed=true;panel.close()});
   }
 },2000);
 j.directions=(key,pan,width)=>{
   if(d.reduce||d.visited?.includes(key))return;
   (d.visited??=[]).push(key);
   for(const [side,visible,arrow] of [['left',pan<-5,'‹'],['right',width+pan>scene.clientWidth+5,'›']]){
     if(!visible)continue;
     const mark=create(scene,'span',arrow,'moreStreet');mark.style[side]='4%';
     setTimeout(()=>mark.remove(),2800);
   }
 };
 j.decorate=()=>{
   if(room!==currentRoom){room=currentRoom;dismissed=false;j.progress()}
   for(const [key,r] of Object.entries(rooms)){
     if(!r.marker)continue;
     const i=chapterEntrances.indexOf(key),c=chapters[i];
     const ready=!c.workshop?c.steps.some(([n,parts])=>!made.has(n)&&parts.every(has)):
       key==='springBanquet'?flowers.size===3&&!made.has(cakeName):
       key==='porcelain'&&pottery.state.step===0&&pottery.state.materials.length===2;
     const done=r.goods.every(x=>x.found())&&(!c||delivered.has(c.product))&&(key!=='springBanquet'||delivered.has(cakeName))&&(key!=='bamboo'||made.has('竹扇'))&&(key!=='porcelain'||pottery.state.collection.length)&&(key!=='embroidery'||made.has('双色布'))&&(key!=='tea'||made.has('茶叶拓笺'));
     const mark=r.marker.querySelector('span')||create(r.marker,'span','','pinState');
     if(key==='embroidery'&&ready){mark.remove();continue}
     mark.textContent=ready?'手作':done?'已游':'';
     mark.classList.toggle('glint',!!ready);
   }
   j.cart?.();
 };
 j.handover=()=>{
   const p=sheet('陆阿翁的货担');
   const loose=pendingLoose(),products=pendingProducts();
   create(p,'h3','本次可归还 · '+loose.length*3+' 文');
   if(loose.length){
     const goods=create(p,'div','','findGrid');
     for(const n of loose){const fig=create(goods,'div');picture(fig,n);create(fig,'div',n)}
   }else create(p,'p','暂无散货');
   create(p,'h3','本次可交付');create(p,'p',products.join('、')||'暂无成品');
   if(loose.length||products.length)btn(p,'全部交付',()=>settle(),'active');
   if(loose.length&&products.length){
     btn(p,'仅交散货',()=>settle('loose'));btn(p,'仅交成品',()=>settle('product'));
   }
   create(p,'p',requirement(level()));
   btn(p,'翻阅货单',()=>bill(level()));btn(p,'查看总账',()=>j.tasks('总账'));
   if(j.cartPage)btn(p,'装点货担',j.cartPage);
 };
 j.receipt=(text,stamps,amount)=>{
   j.progress();
   const i=stamps.shift(),c=chapters[level()];
   const p=sheet(i===undefined?'陆阿翁收讫':chapterName(i));
   if(i!==undefined){
     create(p,'div','货郎印','stamp');j.sound(190,.23);
     create(p,'h3','本章委托已完成');
     create(p,'p',requirement(i));
     if(chapters[i].loose.some(n=>!returned.has(n)))create(p,'p','尚有散货遗落，可稍后寻回');
   }
   create(p,'p',text);create(p,'p','本次入账 '+amount+' 文 · 现有 '+j.balance()+' 文');
   if(stamps.length){btn(p,'收下一枚印',()=>j.receipt('',stamps,0));return}
   if(completedChapters.size===chapters.length&&campaignReturns()===campaignGoods.length&&j.ending&&!d.ended){
     btn(p,'货担重整',j.ending,'active');
     panel.addEventListener('close',()=>{if(!d.ended)j.ending()},{once:true});
     setTimeout(()=>{if(!d.ended&&panel.open&&panel.querySelector('.stamp'))j.ending()},3200);return;
   }
   if(i!==undefined&&i<finalChapter){
     const key=chapterEntrances[i+1];
     const img=create(p,'img','','destination');img.src=rooms[key].image;img.alt=rooms[key].name;
     btn(p,'前往'+rooms[key].name,()=>go(key),'active');
     rooms[key].marker.animate([{filter:'brightness(2)'},{filter:'none'}],{duration:1200});
   }
   if(level()===0&&count(0)>=3&&!delivered.has('纸灯'))create(p,'p','“多谢小友，散货已经寻回了。若能再替老汉糊一盏纸灯，便可前往庭院了。”');
   else create(p,'p',requirement(level()));
   if(!delivered.has(c.product))btn(p,made.has(c.product)?'查看交付':'前往制作',()=>go(chapterEntrances[level()],()=>bill(level())));
   if(level()===finalChapter)btn(p,'核对总账',()=>j.tasks('总账'));
   btn(p,'继续寻物',()=>panel.close());
 };
 j.fly=(name,rect)=>{
   if(d.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const to=$('.open-ledger').getBoundingClientRect();
   const img=picture(document.body,name);
   img.style.cssText='position:fixed;pointer-events:none;z-index:72;object-fit:contain;width:44px;height:44px;left:'+rect.left+'px;top:'+rect.top+'px';
   img.animate([{transform:'scale(1.1)'},{transform:'translate('+(to.left-rect.left)+'px,'+(to.top-rect.top)+'px) scale(.6)'}],{duration:650,easing:'ease-in'}).finished.then(()=>img.remove());
 };
 j.craft=async(name,parts)=>{
   j.progress();j.sound(480);
   if(panel.open)panel.close();
   const reward=chapters.findIndex(c=>c.product===name);
   await j.fuse(name,parts,'',reward<0?'已填入下一道配方':'收入行囊 · 初制获 '+(reward?10:5)+' 文');
 };
 function applySettings(){
   document.documentElement.classList.toggle('still',!!d.reduce);
   for(const a of document.querySelectorAll('audio')){
     a.volume=d.volume;a.muted=a.id==='background-music'?!d.music:!d.sound;
   }
 }
 j.settings=()=>{
   const p=sheet('游历设置');
   const switches=create(p,'div','','settingSwitches');
   const controls=[
     ['music','背景音乐','<path d="M10 23V8l16-4v15M10 12l16-4"/><ellipse cx="6.5" cy="24" rx="3.6" ry="2.8" transform="rotate(-18 6.5 24)" fill="currentColor"/><ellipse cx="22.5" cy="20" rx="3.6" ry="2.8" transform="rotate(-18 22.5 20)" fill="currentColor"/>'],
     ['sound','操作音效','<path d="M13.5 7a2.5 2.5 0 1 1 5 0M6 22q3-3 3-9a7 7 0 0 1 14 0q0 6 3 9Q16 25 6 22ZM13 26q3 5 6 0M4 8l-2 5M28 8l2 5M9 19q7 2 14 0"/>'],
     ['reduce','减少动画','<path d="M3 12h13c6 0 6-8 1-8q-3 0-3 3M6 17h19c6 0 6-8 1-8q-3 0-3 3M3 22h13c6 0 6 7 1 7q-3 0-3-3"/>']
   ];
   for(const [key,label,icon] of controls){
     const b=btn(switches,'',()=>{
       d[key]=!d[key];
       b.setAttribute('aria-checked',String(d[key]));
       applySettings();saveProgress();
     });
     b.setAttribute('role','switch');
     b.setAttribute('aria-label',label);
     b.setAttribute('aria-checked',String(d[key]));
     b.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icon+'</svg>';
     create(b,'span',label);
     create(b,'span','','switchTrack').setAttribute('aria-hidden','true');
   }
   const l=create(p,'label','音量　'),v=create(l,'input');
   v.type='range';v.min=0;v.max=1;v.step=.05;v.value=d.volume;
   v.oninput=()=>{d.volume=Number(v.value);applySettings();saveProgress()};
   btn(p,'重新查看教学',()=>{
     const q=sheet('临溪镇游历指南');
     ['轻点石板路上的铜铃，收入行囊。','左右滑动长街，点木牌进入书坊。','在街上取灯架、书坊找宣纸，翻货单糊灯。','归还任意三件散货，再交纸灯，收取第一枚印。'].forEach(t=>create(q,'p',t));
     if(!has('小铜铃'))btn(q,'从铜铃开始',()=>go('street',()=>{d.guide=0;j.begin()}));
   });
   btn(p,'游戏帮助',()=>{
     const q=sheet('游历小记');
     create(q,'p','点右侧「任务」查看委托。任务里的总账记录七章散货，点物品看线索。精准寻物首次免费，之后每次三文，钱不足时等一分钟即可免费使用。');
     create(q,'p','红点表示尚未游完，手作表示材料齐备。点陆阿翁交货，面具和提线木偶随童玩套装交还。夜景只供赏景，请切回日景进入各处。');
     btn(q,'查看委托',()=>j.tasks('主线'));
   });
   btn(p,'重新开始游戏',()=>{panel.close();resetDialog.showModal()});
 };
 j.init=()=>{
   $('.master-talk').onclick=delivery.onclick=j.handover;
   const wallet=$('.wallet');wallet.onclick=j.wallet;
   wallet.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();j.wallet()}};
   const bag=$('.bag .receipt');
   const actions=create(bag.parentNode,'div','','bagActions');bag.after(actions);
   btn(actions,'去找货郎',j.vendor,'ledger-close');
   if(j.cartPage)btn(actions,'装点货担',j.cartPage,'ledger-close');
   $('.open-settings').onclick=j.settings;
   applySettings();
 };
 const resume=j.resume;
 j.resume=()=>{resume();applySettings();if(saved)saveProgress()};
})(journey);
