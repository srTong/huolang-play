(function(j){
 const {data:d,ui:{$,create,btn,sheet,picture,toast,close,focus,go,bill,detail,chapterName,count,panel}}=j;
 const earned=()=>Object.values(d.awards).reduce((a,b)=>a+b,0);
 j.balance=()=>earned()-d.spent;
 let audio,quiet=true;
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
 function coinSound(){
   if(!d.sound||!window.AudioContext)return;
   try{
     audio??=new AudioContext();audio.resume().catch(()=>{});
     const start=audio.currentTime;
     // Short, inharmonic impacts as coins hit the pouch.
     for(const delay of [0,.064,.153,.196]){
       const t=start+delay,base=1550+Math.random()*390;
       for(const [ratio,level] of [[1,.065],[1.57,.032],[2.43,.02],[3.68,.009]]){
         const wave=audio.createOscillator(),gain=audio.createGain();
         wave.frequency.value=base*ratio;
         gain.gain.setValueAtTime(level*d.volume,t);
         gain.gain.exponentialRampToValueAtTime(.00001,t+.19/ratio);
         wave.connect(gain).connect(audio.destination);wave.start(t);wave.stop(t+.21);
       }
     }
   }catch{}
 }
 function coin(amount){
   const el=create(document.body,'b','+'+amount+' 文','coinFly');
   const to=$('.wallet').getBoundingClientRect();
   el.animate([{left:'46%',top:'52%'},{left:to.left+'px',top:to.top+'px'}],{duration:d.reduce?1:800,easing:'ease-in'}).finished.then(()=>el.remove());
   if(!panel.open)coinSound();
 }
 // The saved award keys are also the idempotency keys for old games.
 const rates={goods:3,ordinary:5,complex:10,chapter:5,stamp:5,craft:10,porcelain:15,town:20,collector:15};
 const legacy=!!saved&&!d.journal;
 if(!d.journal){
   d.journal=Object.entries(d.awards).map(([key,value])=>({label:key,value}));
   if(d.spent)d.journal.push({label:'旧档支出合计（无逐笔记录）',value:-d.spent});
 }
 const record=(label,value)=>d.journal.push({label,value,time:Date.now()});
 j.spend=(label,cost)=>{
   if(!Number.isSafeInteger(cost)||cost<0||cost>j.balance())return false;
   if(cost){d.spent+=cost;record(label,-cost)}
   return true;
 };
 function newAwards(goods,completed){
   const rows=[];
   function add(key,value,label=key){
     if(!Object.hasOwn(d.awards,key))rows.push({key,value,label});
   }
   for(const n of goods)if(looseNames.includes(n)&&!toyParts.includes(n))add('归还'+n,rates.goods);
   chapters.forEach((c,i)=>{
     if(!c.workshop&&made.has(c.product))add('初制'+c.product,i?rates.complex:rates.ordinary);
     if(c.loose.every(n=>goods.has(n)))add(c.title+'全收集',rates.chapter,c.title+' · 散货集齐');
     if(completed.has(c.product))add('货郎印·'+c.title,rates.stamp);
   });
   for(const n of ['竹扇','双色布','茶叶拓笺',cakeName])if(made.has(n))add('雅趣·'+n,rates.craft,'首次手作 · '+n);
   const porcelain=pottery.state.collection.length>0||delivered.has('一泥成器');
   if(porcelain)add('首次烧成瓷器',rates.porcelain);
   if(campaignGoods.every(n=>goods.has(n)))add('货担重整',rates.town,'全镇散货全部归还');
   if(porcelain&&['竹扇','双色布','茶叶拓笺',cakeName].every(n=>made.has(n)))add('成就 · 百工巧手',rates.collector);
   return rows;
 }
 const total=rows=>rows.reduce((sum,row)=>sum+row.value,0);
 j.rewards=()=>{
   const rows=newAwards(returned,completedChapters);
   for(const {key,label,value} of rows){
     d.awards[key]=value;
     record((legacy&&quiet?'补发 · ':'')+label,value);
   }
   j.cartRewards();
   if(!quiet&&rows.length)coin(total(rows));
   quiet=false;
   return rows;
 };
 function preview(loose,products){
   const goods=new Set([...returned,...loose]);
   if(products.includes('童玩套装'))toyParts.forEach(n=>goods.add(n));
   const completed=new Set(completedChapters);
   collectStamps(goods,new Set([...delivered,...products]),completed);
   return newAwards(goods,completed);
 }
 function breakdown(p,rows,estimate=false){
   const box=create(p,'div','','rewardLines');
   const groups=new Map();
   for(const {label,value} of rows)groups.set(label,(groups.get(label)||0)+value);
   function line(label,amount){
     const row=create(box,'div');
     create(row,'span',label);create(row,'span',amount+' 文');
   }
   for(const [label,value] of groups)line(label,'+'+value);
   line(estimate?'全部交付预计到账':'本次合计',total(rows));
 }
 function ledgerLine(parent,label,value){
   const row=create(parent,'div','','accountLine');
   create(row,'span',label);
   return create(row,'b',value+' 文');
 }
 function rules(){
   const p=sheet('临溪赏格');
   btn(p,'返回流水账',j.wallet);
   create(p,'p','每件散货、每种成品、每章及每项成就只计一次。重复制作、重看结局均不再发钱。');
   for(const [name,key] of [
     ['普通散货 · 每件归还','goods'],['初制纸灯','ordinary'],['初制童玩套装、行路雨具、黄酒 · 各','complex'],
     ['每章散货全部归还','chapter'],['每枚货郎印','stamp'],['竹扇、双色布、茶叶拓笺、春宴花糕 · 各首次','craft'],
     ['首次烧成并收存或交付瓷器','porcelain'],['全镇散货全部归还','town'],['百工巧手 · 完成以上五种手作','collector']
   ])ledgerLine(p,name,'+'+rates[key]);
   create(p,'p','面具、提线木偶随套装归还，计入集齐进度，不另付散货钱。半成品不单独计奖。旧档已领赏钱按原额保留。','questTip');
 }
 j.wallet=()=>{
   const p=sheet('临溪流水账');
   const balance=create(p,'section','','accountSummary');
   ledgerLine(balance,'现有铜钱',j.balance());
   ledgerLine(balance,'累计收入',earned());
   ledgerLine(balance,'累计支出',d.spent);
   btn(p,'临溪百货铺',j.shop,'active');btn(p,'查阅奖励规则',rules);
   const tabs=create(p,'nav');
   const list=create(p,'div');
   function show(filter){
     list.replaceChildren();
     for(const b of tabs.children)b.classList.toggle('active',b.textContent===filter);
     for(const item of [...d.journal].reverse()){
       if(filter==='收入'&&item.value<0||filter==='支出'&&item.value>0)continue;
       const amount=ledgerLine(list,item.label,(item.value>0?'+':'')+item.value);
       if(item.value<0)amount.className='expense';
     }
     if(!list.childElementCount)create(list,'p','暂无记录');
   }
   for(const label of ['全部','收入','支出'])btn(tabs,label,()=>show(label));
   show('全部');
 };
 function showReceipt(rows,proceed){
   const p=sheet('陆阿翁的账簿');
   const book=create(p,'section','','settlement');
   for(const r of rows)ledgerLine(book,r.label,'+'+r.value);
   const sum=total(rows),after=j.balance(),before=after-sum;
   if(!sum)create(book,'p','本次没有新增赏钱，已领项目不重复计奖。');
   ledgerLine(book,'本次所得',sum).parentElement.classList.add('subtotal');
   ledgerLine(book,'原有铜钱',before);
   const current=ledgerLine(book,'现有铜钱',after);
   const seal=create(book,'span','收讫','accountSeal');
   const reduced=d.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(!reduced&&sum){
     const start=performance.now();
     function roll(now){
       if(!current.isConnected||!panel.open)return;
       const t=Math.min(1,Math.max(0,(now-start)/680));
       current.textContent=before+Math.round(sum*(1-(1-t)**3))+' 文';
       if(t<1)requestAnimationFrame(roll);
     }
     requestAnimationFrame(roll);
     seal.animate([{opacity:0,transform:'scale(2) rotate(-16deg)'},{opacity:1,transform:'scale(.94) rotate(-9deg)'},{transform:'rotate(-9deg)'}],{delay:450,duration:280,fill:'backwards'});
   }
   if(sum)coinSound();
   const accept=btn(p,'收下',()=>{
     accept.disabled=true;p.removeEventListener('cancel',cancel);
     proceed();
   },'active acceptCoins');
   function cancel(event){event.preventDefault();accept.click()}
   p.addEventListener('cancel',cancel);
   p.querySelector('header button').onclick=()=>accept.click();
 }
 let selectedItem=null;
 let idle=0,stage=0,targetKey='',lastTick=performance.now(),lit=null;
 function clearLight(){
   lit?.classList.remove('nearbyClue');lit=null;
   scene.querySelector('.clueEdge')?.remove();
 }
 j.progress=()=>{idle=stage=0;lastTick=performance.now();clearLight()};
 function nearby(n){
   if(n==='木剑'&&!basket.disabled)return basket;
   if(n==='竹编杯套'&&!cup.disabled)return cup;
   if(n==='燕子风筝')return guest;
   if(n==='灯架')return frameGood;
   if(n==='瓷土'||n==='清水')return [...rooms.porcelain.layer.querySelectorAll('button')].find(b=>b.textContent===n);
   const flower=blossoms.findIndex(([name])=>name===n);
   return flower<0?allItems.get(n)?.pickup:flowerButtons[flower];
 }
 j.hint=(p,n,key)=>{
   if(has(n)||returned.has(n))return;
   selectedItem=n;
   const b=btn(p,'精准寻物 · 3 文',async()=>{
     if(has(n)||j.balance()<3||changingRoom)return;
     b.disabled=true;
     await go(key,()=>{
       const el=nearby(n);
       if(!el?.isConnected||has(n)||!j.spend('精准寻找'+n,3))return;
       focus(el);el.classList.add('preciseClue');
       setTimeout(()=>el.classList.remove('preciseClue'),3500);
       refreshTasks();j.progress();
     });
   });
   b.disabled=j.balance()<3;
   if(b.disabled)create(p,'p','铜钱不足，仍可免费查看线索，或等待街坊提醒。','questTip');
 };
 function sideOf(el){
   if(!el)return '';
   const r=el.getBoundingClientRect(),v=scene.getBoundingClientRect();
   return r.right<v.left+10?'左':r.left>v.right-10?'右':'';
 }
 function showDirection(el){
   const side=sideOf(el),edge=scene.querySelector('.clueEdge');
   if(!side){
     edge?.remove();
     el.classList.add('nearbyClue');
     return;
   }
   el.classList.remove('nearbyClue');
   const arrow=edge||create(scene,'span','','clueEdge');
   arrow.textContent=side==='左'?'‹ 往左看':'往右看 ›';
   arrow.dataset.side=side;
 }
 function hintTick(){
   const now=performance.now(),delta=Math.max(0,Math.min(1500,now-lastTick));lastTick=now;
   if(document.hidden||changingRoom||!scene.classList.contains('collecting')||document.querySelector('dialog[open]')||scene.classList.contains('night'))return;
   const goal=j.objective();
   if(selectedItem&&(has(selectedItem)||returned.has(selectedItem)))selectedItem=null;
   const n=selectedItem||goal.item,key=placements[n]?.[1]||goal.key;
   const next=[level(),n,goal.label,key,currentRoom,roomView].join('|');
   if(next!==targetKey){targetKey=next;j.progress()}
   if(!n)return;
   if(stage===3){
     if(lit)showDirection(lit);
     return;
   }
   idle+=delta;
   if(idle<(stage+1)*30000)return;
   const here=currentRoom===key&&roomView==='main';
   const name=rooms[key].name;
   if(stage===0){
     const side=here&&sideOf(nearby(n));
     toast(here?'街坊：“找'+n+'？'+(side?'往'+side+'边走走看。':'就在附近，仔细瞧瞧。')+'”':
       n==='木剑'?'竹匠：“方才有个孩子，抱着木剑往竹院去了。”':'陆阿翁：“'+n+'嘛，去'+name+'那头打听打听吧。”');
   }else if(stage===1){
     const hint=placements[n]?.[4]||blossoms.find(([flower])=>flower===n)?.[3]||({瓷土:'铺面左侧的地上',清水:'铺面右侧的水缸旁'})[n];
     toast(n==='木剑'?'竹匠：“那只竹篮底下，似乎压着什么东西。”':'街坊：“去'+name+'看看，'+(hint||'沿路仔细看看')+'。”');
   }else{
     lit=here?nearby(n):currentRoom==='street'?rooms[key].marker:$('.courtyard-back');
     if(lit)showDirection(lit);
     toast(here?(sideOf(lit)?'街坊：“往'+sideOf(lit)+'边看，有动静。”':'街坊：“瞧，那边似乎动了一下。”'):'陆阿翁：“去'+name+'找找'+n+'吧。”');
   }
   stage++;
 }
 setInterval(hintTick,1000);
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
   create(p,'h3','本次可归还 · '+loose.length+' 件');
   if(loose.length){
     const goods=create(p,'div','','findGrid');
     for(const n of loose){const fig=create(goods,'div');picture(fig,n);create(fig,'div',n)}
   }else create(p,'p','暂无散货');
   create(p,'h3','本次可交付');create(p,'p',products.join('、')||'暂无成品');
   if(loose.length||products.length){
     breakdown(p,preview(loose,products),true);
     btn(p,'全部交付',()=>settle(),'active');
   }
   if(loose.length&&products.length){
     btn(p,'仅交散货 · '+total(preview(loose,[]))+' 文',()=>settle('loose'));btn(p,'仅交成品 · '+total(preview([],products))+' 文',()=>settle('product'));
   }
   create(p,'p',requirement(level()));
   btn(p,'翻阅货单',()=>bill(level()));btn(p,'查看总账',()=>j.tasks('总账'));
   if(j.cartPage)btn(p,'装点货担',j.cartPage);
 };
 j.receipt=(text,stamps,rows)=>{
   j.progress();
   if(rows)return showReceipt(rows,()=>stamps.length?j.receipt(text,stamps,null):panel.close());
   const i=stamps.shift(),c=chapters[level()];
   const p=sheet(i===undefined?'陆阿翁收讫':chapterName(i));
   if(i!==undefined){
     create(p,'div','货郎印','stamp');j.sound(190,.23);
     create(p,'h3','本章委托已完成 ✓');
     const chapter=chapters[i],local=chapter.loose.filter(n=>returned.has(n)).length;
     const left=chapter.loose.length-local;
     if(i===0)create(p,'p','“这枚货郎印，便赠与你作个纪念。”');
     for(const [label,num,max] of [['本章散货',local,chapter.loose.length],['全镇散货',campaignReturns(),campaignGoods.length]]){
       const line=create(p,'div','','accountLine');create(line,'span',label+' · 已归还');create(line,'b',num+'/'+max);
     }
     if(left)create(p,'p','尚有'+(left===1?'一':left)+'件散货未归还，日后可再来寻找。');
     if(i===0&&campaignReturns()<campaignGoods.length)create(p,'p','“还有些零碎物件散在镇上，倒也不急。待你游遍临溪镇，再替老汉一并寻回便好。”');
     if(i<finalChapter&&campaignReturns()<campaignGoods.length)create(p,'p','终章须归还全镇 '+campaignGoods.length+' 件散货，沿途可随时补找。','questTip');
   }
   if(text)create(p,'p',text);
   create(p,'p','钱袋现有 '+j.balance()+' 文');
   if(stamps.length){btn(p,'收下一枚印',()=>j.receipt('',stamps,null));return}
   if(completedChapters.size===chapters.length&&campaignReturns()===campaignGoods.length&&j.ending&&!d.ended){
     btn(p,'货担重整',j.ending,'active');
     panel.addEventListener('close',()=>{if(!d.ended)j.ending()},{once:true});
     return;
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
   await j.fuse(name,parts,'',reward<0?'已填入下一道配方':'收入行囊 · 初制获 '+(reward?rates.complex:rates.ordinary)+' 文');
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
     ['轻点石板路上的铜铃，收入行囊。','左右滑动长街，点木牌进入书坊。','在街上取灯架、书坊找宣纸，翻货单糊灯。','归还任意三件散货和交付纸灯，顺序不限。两项办齐即可领印。'].forEach(t=>create(q,'p',t));
     if(!completedChapters.has('纸灯'))btn(q,'继续新手引导',()=>{close();j.restartGuide()});
   });
   btn(p,'游戏帮助',()=>{
     const q=sheet('游历小记');
     create(q,'p','点右侧「任务」查看委托。任务里的总账记录七章散货，点物品看线索。寻物停滞时，街坊会在三十秒、六十秒和九十秒逐步提示，不收铜钱。主动精准寻物每次三文。');
     create(q,'p','红点表示尚未游完，手作表示材料齐备。点陆阿翁交货，面具和提线木偶随童玩套装交还。夜景只供赏景，请切回日景进入各处。');
     btn(q,'查看委托',()=>j.tasks('主线'));
   });
   btn(p,'重新开始游戏',()=>{panel.close();resetDialog.showModal()});
 };
 j.init=()=>{
   $('.master-talk').onclick=delivery.onclick=j.handover;
   const wallet=$('.wallet');wallet.title='查看临溪流水账';wallet.onclick=j.wallet;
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
