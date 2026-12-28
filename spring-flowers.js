const blossoms = [
  ['桃花',90,25,'席右桃枝','#ffabb0',5],
  ['杏花',60,18,'屋檐旁','#fff3dd',5],
  ['梅花',50,55,'假山旁','#db4654',5],
  ['桂花',72,19,'席后绿树','#ffc351',4],
  ['玫瑰',40,79,'前景矮枝','#be2855',9]
];
function blossomArt(i){
 const [paper,ink,heart]=[
  ['#f9d6cd','#af6660','#c97370'],['#fff6df','#b99a7e','#e2a487'],
  ['#dc7870','#873a39','#ab403e'],['#f9d581','#ad7636','#d89536'],['#df8785','#833a44','#a23a4a']
 ][i];
 const repeat=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
 const leaf=(x,y,a,s)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
 <path d="M0 0 Q-15 -17 2 -39 Q12 -18 0 0" fill="#637e67" stroke="#455f50" stroke-width=".8"/>
 <path d="M0 0 Q-3 -17 2 -38 M-1 -9L-6 -17 M-1 -14L4 -22 M-1 -21L-4 -27" fill="none" stroke="#b6af7d" stroke-width=".75"/></g>`;
 function flower(x,y,size,turn){
  const n=i===3?4:5;
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">
  ${repeat(i===4?3:1,k=>`<g transform="rotate(${k*37}) scale(${1-k*.24})">
  ${repeat(n,j=>`<g transform="rotate(${360*j/n+Math.sin(j)*6}) scale(${.92+.09*Math.cos(j*3)} 1)">
  <path d="M0 2 C-5 -3 -16 -14 -9 -20 Q-5 -25 0 -22 Q8 -26 11 -17 Q12 -8 0 2" fill="${paper}" stroke="${ink}" stroke-width=".72"/>
  <path d="M0 1Q-11 -8 -8 -17Q0 -9 9 -16Q7 -5 0 1" fill="${heart}" opacity=".38"/>
  ${repeat(7,m=>`<path d="M0 1 Q${m-4} -8 ${(m-3)*2.6} ${-20+Math.abs(m-3)*1.6}" fill="none" stroke="${ink}" opacity=".48" stroke-width=".36"/>`)}</g>`)}</g>`)}
  ${repeat(14,j=>`<g transform="rotate(${j*137})"><path d="M0 0L1 -${5+j%5}" stroke="#885432" stroke-width=".49"/><ellipse cx="1" cy="-${5+j%5}" rx="1" ry=".72" fill="#d7983e" stroke="#835129" stroke-width=".3"/></g>`)}</g>`;
 }
 return `<svg viewBox="0 0 112 112" aria-hidden="true">
 <path d="M5 103 Q27 86 42 65 L72 38 93 12 M39 69L24 40 M58 51L93 56" fill="none" stroke="#614f3d" stroke-width="3" stroke-linecap="round"/>
 ${leaf(32,78,-68,.84)}${leaf(40,69,148,.96)}${leaf(69,42,-22,1)}${leaf(73,49,68,.97)}${leaf(45,64,116,1.25)}
 ${i===3?repeat(13,j=>flower(54+Math.cos(j*2.4)*Math.sqrt(j)*9,47+Math.sin(j*2.4)*Math.sqrt(j)*8,.36+j%3*.065,j*31)):flower(76,34,.76,21)+flower(26,40,.55,49)+flower(47,61,1.14,-16)}
 <g transform="translate(91 15) rotate(36)"><ellipse rx="5" ry="8" fill="${heart}" stroke="${ink}"/><path d="M-5 0Q0 13 5 0L0 3Z" fill="#566448"/></g></svg>`;
}
