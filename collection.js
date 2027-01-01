(function(j){
 const {data:d,ui:{$,create,btn,sheet,picture,toast,close,go,bill,panel}}=j;
 const date=()=>new Date().toLocaleDateString('zh-CN');
 j.record=(name,label,image)=>{
   const list=d.works[name]??={};
   const first=list[label]?.date||date();
   delete list[label];
   list[label]={label,image,date:first};
 };
 j.cartRewards=()=>{
   if(completedChapters.size===chapters.length&&campaignReturns()===campaignGoods.length&&!d.owned.includes('百工锦幡'))d.owned.push('百工锦幡');
 };
 const shop=[
   ['天青丝线',5,null,'绣坊 · 天青丝线'],['菱花纹',8,null,'绣坊 · 菱花锦'],
   ['青玉扇坠',8,null,'竹扇 · 碧丝金珠流苏','fan'],
   ['六瓣雪花模',10,null,'春宴 · 六瓣花糕'],['金桂锦',15,null,'绣坊 · 金桂织纹'],['胭脂红釉',20,null,'瓷坊 · 新釉色'],
   ['铜铃挂件',10,'小铜铃','货担挂饰'],['荷花灯饰',15,'荷花灯','货担挂饰'],['春水布幔',20,'围巾','货担装饰'],
   ['锦绣篷帘',35,null,'货担 · 绛红描金帘','canopy'],
   ['临溪细雨',30,null,'长街 · 细雨','weather'],['冬日落雪',30,null,'长街 · 飞雪','weather'],
   ['典藏 · 紫袍货郎',60,null,'长街 · 紫袍金边装扮','robe'],['百工锦幡',0,'香囊','集齐七印与全部散货获赠']
 ];
 function locate(precise){
   const p=sheet(precise?'精准寻物':'寻物线索');
   btn(p,'返回百货铺',j.shop);
   create(p,'p',precise?'选定物品后再确认定位。每次三文，街坊的分级提示免费。':'普通线索免费。花一文可查看物品在画面中的方位，买过可重看。');
   const names=Object.keys(placements).filter(n=>!has(n)&&!returned.has(n)&&allItems.has(n));
   if(!names.length)create(p,'p','可寻找的物品都已收入行囊。');
   for(const n of names)btn(p,n,()=>detail(n));
 }
 j.shop=()=>{
   const p=sheet('临溪百货铺');
   btn(p,'返回流水账',j.wallet);
   create(p,'p','钱袋 '+j.balance()+' 文 · 主线无需花钱。手作解锁后，下次进入工坊即可使用。','questTip');
   btn(p,'寻物线索 · 1 文',()=>locate(false));
   btn(p,'精准寻物 · 3 文',()=>locate(true));
   for(const [name,cost,icon,desc,style] of shop){
     const owned=d.owned.includes(name),worn=d.worn.includes(name),wearable=icon||style;
     const row=create(p,'div','','shopRow');
     const info=create(row,'div');
     create(info,'strong',name);create(info,'small',desc);
     const b=btn(row,owned?wearable?worn?'卸下':'装上':'已解锁':cost?cost+' 文':'未达成',()=>{
       if(!b.isConnected)return;
       const top=p.scrollTop;
       if(!owned){
         if(!cost||d.owned.includes(name)||!j.spend('购入'+name,cost))return;
         d.owned.push(name);
       }
       if(style==='weather')d.worn=d.worn.filter(n=>!['临溪细雨','冬日落雪'].includes(n));
       if(wearable)d.worn=worn?d.worn.filter(n=>n!==name):[...d.worn,name];
       refreshTasks();j.shop();p.scrollTop=top;
       toast(owned?(worn?'已卸下':'已装上')+name:'已购入'+name+' · 余 '+j.balance()+' 文');
     },worn?'active':'');
     b.disabled=owned?!wearable:!cost||cost>j.balance();
   }
 };
 const robe=document.createElement('span');robe.className='robeTint';$('.peddler').after(robe);
 const weather=create(scene,'div','','marketWeather');
 weather.setAttribute('aria-hidden','true');
 function dress(){
   scene.classList.toggle('violetRobe',d.worn.includes('典藏 · 紫袍货郎'));
   rack.classList.toggle('silkCanopy',d.worn.includes('锦绣篷帘'));
   const kind=d.worn.includes('临溪细雨')?'rain':d.worn.includes('冬日落雪')?'snow':'';
   weather.dataset.kind=kind;
   weather.replaceChildren();
   if(kind)for(let i=0;i<64;i++){
     const flake=create(weather,'i');
     flake.style.cssText='left:'+Math.random()*110+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*8+'s;animation-duration:'+((kind==='rain'?.75:5)*(1+Math.random()))+'s;opacity:'+(.35+Math.random()*.6);
   }
 }
 const stages=['风翻货担','扶正货担，挂上纸灯','添上拨浪鼓与木偶','添上雨伞、布匹与斗笠','添上竹蜻蜓','添上青瓷小碟','系上桃花手帕','百物归位，货担重整'];
 j.cartPage=()=>{
   const p=sheet('陆家货担'),i=completedChapters.size;
   create(p,'h3',i+' 枚货郎印 · '+stages[i]);
   if(i<chapters.length)create(p,'p','下一枚印 · '+stages[i+1]);
   create(p,'p','下一站的场景可随时进入，集印可重整货担。');
   btn(p,'临溪百货铺',j.shop);
   if(d.ended)btn(p,'重温结局',j.ending);
 };
 const rack=$('.master-rack');
 const cartButton=btn(rack,'',j.cartPage,'cartLook');
 cartButton.setAttribute('aria-label','查看货担成长');
 let lastCart='';
 j.cart=()=>{
   const i=completedChapters.size,key=i+'|'+d.worn.join();
   if(lastCart===key)return;
   lastCart=key;dress();
   scene.classList.toggle('upright',i>0);
   rack.replaceChildren(cartButton);
   const extras=[...(i>=2?['拨浪鼓','提线木偶']:[]),...(i>=3?['雨伞','围巾','斗笠']:[]),...(i>=4?['竹蜻蜓']:[]),...(i>=5?['青瓷小碟']:[]),...(i>=6?['桃花手帕']:[]),...(i>=7?['食盒','团扇']:[]),...shop.filter(a=>a[2]&&d.worn.includes(a[0])).map(a=>a[2])];
   extras.forEach((name,k)=>{
     const img=picture(rack,name);
     img.style.cssText='position:absolute;pointer-events:none;width:24%;height:28%;left:'+((k%4)*22)+'%;top:'+(Math.floor(k/4)*24)+'%;transform:rotate('+(k%2?12:-9)+'deg)';
   });
 };
 let seconds=0;
 setInterval(()=>{if(!document.hidden&&scene.classList.contains('collecting')&&++seconds===60){seconds=0;d.minutes++;saveProgress()}},1000);
 j.ending=()=>{
   d.ended=true;saveProgress();close();
   const film=create(document.body,'dialog','','sunset');
   film.showModal();
   const town=create(film,'div','','town');
   const cast=create(town,'div','','procession');
   for(const [file,cls] of [['child-green-wave-nod-defringed-v2','kid'],['peddler-calling-30-percent','elder'],['cart-goods-sway-hd-mobile','barrow'],['child-purple-wave-drawn-mobile','kid']]){
     const img=create(cast,'img','',cls);img.src='assets/animations/'+file+'.webp';
   }
   const seals=create(film,'div','','lastSeals');
   chapters.forEach((c,i)=>create(seals,'span','货郎印','stamp').style.animationDelay=(.35+i*.27)+'s');
   campaignGoods.forEach((name,i)=>{
     const img=picture(town,name);img.className='returning';
     img.style.setProperty('--start',(i%2?1:-1)*(35+i%5*5)+'vw');
     img.style.animationDelay=(2.3+i*.11)+'s';
   });
   for(const n of ['纸灯','提线木偶','雨伞','围巾'])picture(cast,n).className='displayGoods';
   const line=create(film,'p','“多亏了小友，这一担货总算又齐整了。”');
   const later=setTimeout(()=>line.textContent='“日后若再来临溪镇，记得寻老汉讨一声铃响。”',7100);
   const timer=setTimeout(summary,d.reduce?50:10000);
   function summary(){
     clearTimeout(timer);clearTimeout(later);film.close();film.remove();
     const p=sheet('南宋市井行');
     create(p,'div','货担重整','stamp');create(p,'h3','七枚货郎印尽数集齐');
     create(p,'p','“多亏了小友，这一担货总算又齐整了。日后若再来临溪镇，记得寻老汉讨一声铃响。”');
     for(const t of ['寻回散货　'+campaignReturns()+'/'+campaignGoods.length,'完成委托　'+completedChapters.size+'/'+chapters.length,'累计获得　'+Object.values(d.awards).reduce((a,b)=>a+b,0)+' 文','游历时间　'+d.minutes+' 分钟'])create(p,'p',t);
     btn(p,'继续游历',()=>panel.close(),'active');
   }
   btn(film,'跳过',summary);film.oncancel=e=>{e.preventDefault();summary()};
 };
 const resume=j.resume;
 j.resume=()=>{resume();if(!d.ended&&completedChapters.size===chapters.length&&campaignReturns()===campaignGoods.length)j.ending()};
})(journey);
