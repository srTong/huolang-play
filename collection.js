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
 const shop=[['天青丝线',5],['菱花纹',8],['铜铃挂件',10,'小铜铃'],['荷花灯饰',15,'荷花灯'],['春水布幔',20,'围巾'],['百工锦幡',0,'香囊']];
 j.shop=p=>{
   create(p,'h3','装点货担 · 丝线与纹样可在绣坊使用');
   for(const [name,cost,icon] of shop){
     const owned=d.owned.includes(name),worn=d.worn.includes(name);
     if(!cost&&!owned){create(p,'p','集齐七印、全部散货，得百工锦幡。');continue}
     const b=btn(p,name+' · '+(owned?icon?worn?'卸下':'装上':'已入绣坊':cost+' 文'),()=>{
       if(!owned){
         if(j.balance()<cost||d.owned.includes(name))return;
         d.spent+=cost;d.owned.push(name);
       }
       if(icon)d.worn=worn?d.worn.filter(n=>n!==name):[...d.worn,name];
       refreshTasks();j.wallet();
     });
     b.disabled=owned?!icon:cost>j.balance();
   }
 };
 const stages=['风翻货担','扶正货担，挂上纸灯','添上拨浪鼓与木偶','添上雨伞、布匹与斗笠','添上竹蜻蜓','添上青瓷小碟','系上桃花手帕','百物归位，货担重整'];
 j.cartPage=()=>{
   const p=sheet('陆家货担'),i=completedChapters.size;
   create(p,'h3',i+' 枚货郎印 · '+stages[i]);
   if(i<chapters.length)create(p,'p','下一枚印 · '+stages[i+1]);
   create(p,'p','下一站的场景可随时进入，集印可重整货担。');
   btn(p,'装点货担',j.wallet);
   if(d.ended)btn(p,'重温结局',j.ending);
 };
 const rack=$('.master-rack');
 const cartButton=btn(rack,'',j.cartPage,'cartLook');
 cartButton.setAttribute('aria-label','查看货担成长');
 let lastCart='';
 j.cart=()=>{
   const i=completedChapters.size,key=i+'|'+d.worn.join();
   if(lastCart===key)return;
   lastCart=key;
   scene.classList.toggle('upright',i>0);
   rack.replaceChildren(cartButton);
   const extras=[...(i>=2?['拨浪鼓','提线木偶']:[]),...(i>=3?['雨伞','围巾','斗笠']:[]),...(i>=4?['竹蜻蜓']:[]),...(i>=5?['青瓷小碟']:[]),...(i>=6?['桃花手帕']:[]),...(i>=7?['食盒','团扇']:[]),...shop.filter(a=>d.worn.includes(a[0])).map(a=>a[2])];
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
     const p=sheet('江南市井行');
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
