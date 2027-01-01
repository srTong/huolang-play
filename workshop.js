// Save at interaction boundaries as well as when an embedded workshop closes.
const workshop=(()=>{
 const options=new URLSearchParams(location.search);
 const key='linxi-work:'+options.get('seed')+':'+location.pathname.split('/').pop();
 let snapshot=null,read=null,previous='';
 try{snapshot=JSON.parse(localStorage.getItem(key))}catch{}
 const save=()=>{
   if(!read)return;
   try{
     const state=read();if(!state)return;
     const value=JSON.stringify(state);
     if(previous!==value){localStorage.setItem(key,value);previous=value}
   }catch{}
 };
 addEventListener('pagehide',save);
 document.addEventListener('visibilitychange',save);
 document.addEventListener('click',()=>queueMicrotask(save),true);
 document.addEventListener('pointerup',()=>queueMicrotask(save),true);
 setInterval(save,500);
 const own=n=>options.getAll('own').includes(n);
 const show=(src,label)=>{
   const preview=document.createElement('dialog');
   const img=new Image();img.src=src;img.alt=label;
   preview.append(img,document.createElement('br'),label,document.createElement('br'));
   const button=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=()=>{preview.close();fn()};preview.append(b)};
   button('再织一幅',()=>choosePattern());
   button('返回货单',()=>parent.postMessage('weave-close','*'));
   preview.onclose=()=>preview.remove();document.body.append(preview);preview.showModal();
 };
 function collect(src,label){
   const tile=document.createElement('canvas');
   tile.width=320;tile.height=Math.round(320*src.height/src.width);
   const ctx=tile.getContext('2d');ctx.fillStyle='#f9efd9';ctx.fillRect(0,0,tile.width,tile.height);ctx.drawImage(src,0,0,tile.width,tile.height);
   parent.postMessage({type:'work-art',image:tile.toDataURL('image/jpeg',.8),label},'*');
 }
 if(options.has('still'))document.documentElement.classList.add('still');
 return {snapshot,watch:fn=>{read=fn},save,own,show,collect,options};
})();
