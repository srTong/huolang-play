// Closed cross-section swept around the wheel axis. UVs stay attached to the clay.
function makePorcelainRenderer(){
 const surface=document.createElement('canvas');
 surface.width=surface.height=720;
 const gl=surface.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function compile(type,source){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 compile(gl.VERTEX_SHADER,`
 attribute vec4 ring;
 attribute vec3 normal;
 uniform float angle;
 varying vec3 N;
 varying vec2 uv;
 varying float side;
 void main(){
  float a=ring.z*6.2831853+angle;
  vec2 axis=vec2(sin(a),cos(a));
  vec3 pos=vec3(axis.x*ring.x,ring.y,axis.y*ring.x);
  gl_Position=vec4(pos.x/180.,(145.-pos.y*.989-pos.z*.148)/180.,-(pos.z*.989-pos.y*.148)/230.,1.);
  N=vec3(normal.x*axis.x,normal.y,normal.x*axis.y);
  uv=ring.zw; side=normal.z;
 }`);
 compile(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec3 N;
 varying vec2 uv;
 varying float side;
 uniform sampler2D carving,liquid;
 uniform float carved,fired,heat,rows;
 uniform vec3 tint;
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float cut(vec2 v){return texture2D(carving,v).r;}
 void main(){
  vec3 n=normalize(N);
  vec3 T=normalize(vec3(n.z+.0001,0.,-n.x));
  vec3 B=cross(n,T);
  float outer=step(.5,side);
  float grain=noise(uv*vec2(512.,256.))-.5;
  float fleck=noise(uv*vec2(190.,104.))-.5;
  float streak=sin(uv.y*rows+sin(uv.x*12.566)*.44+fleck*.2);
  float run=pow(noise(vec2(uv.x*43.,3.)),3.)*1.65+noise(vec2(uv.x*16.,uv.y*3.))*.48;
  float wetness=texture2D(liquid,vec2((uv.x*64.+.5)/65.,(uv.y*32.+.5-run)/33.)).r;
  wetness=max(wetness,texture2D(liquid,vec2((uv.x*64.+.5)/65.,(uv.y*32.+.5)/33.)).r*.58);
  float drip=noise(vec2(uv.x*60.,uv.y*5.))*.26+sin(uv.x*144.5)*.045;
  float layer=smoothstep(.08,.53,wetness+drip*min(wetness*4.,1.));
  float wet=layer*(1.-fired);
  float glazed=max(fired,wet);
  float edge=wet*(1.-wet);
  vec2 d=vec2(.0014,.0026);
  float mask=outer*(1.-smoothstep(carved,carved+.003,uv.x))*step(.001,carved);
  float recess=cut(uv)*mask;
  float du=(cut(uv+d.xy*vec2(1,0))-cut(uv-d.xy*vec2(1,0)))*mask;
  float dv=(cut(uv+vec2(0,d.y))-cut(uv-vec2(0,d.y)))*mask;
  n=normalize(n+(T*du+B*dv)*mix(1.25,.83,glazed)+(T*grain*.14+B*(streak*.075+fleck*.13))*(1.-.93*glazed));
  vec3 light=normalize(vec3(-.54,-.78,.66)),view=normalize(vec3(0.,-.15,1.));
  float broad=max(0.,dot(n,light)*.48+.52);
  float rim=pow(1.-max(0.,dot(n,view)),3.);
  float cavity=mix(.52+.45*exp(-uv.y*9.),1.,smoothstep(-.8,.3,side));
  vec3 clay=vec3(.695,.481,.335)+vec3(grain*.077+fleck*.051+streak*.032+noise(uv*vec2(12,7))*.042);
  vec3 body=mix(tint,vec3(.99,.956,.89),.18+heat*.19);
  vec3 base=mix(clay,mix(body*vec3(.87,.93,.91),body,fired),glazed);
  float shine=max(0.,dot(n,normalize(light+view)));
  vec3 col=base*(.53+.52*broad)+vec3(.035,.024,.014)*max(0.,n.y);
  col+=vec3(1.,.977,.9)*(pow(shine,13.)*.085+pow(shine,65.)*(.06*(1.-glazed)+wet*.19));
  col+=glazed*(rim*.092+vec3(.036,.04,.042)*smoothstep(.90,1.,dot(n,normalize(vec3(.8,-.2,.6)))));
  col+=edge*.23;
  float bevel=clamp(du*.64+dv*.76,-1.,1.);
  col+=vec3(1.,.98,.88)*max(0.,bevel)*.32;
  col-=vec3(.16,.15,.13)*max(0.,-bevel);
  col*=1.-recess*mix(.23,.12,glazed);
  col-=recess*glazed*vec3(.052,.019,.014);
  col*=cavity*(1.-.12*smoothstep(.91,1.,uv.y));
  gl_FragColor=vec4(col,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const uniform=name=>gl.getUniformLocation(program,name);
 const u=Object.fromEntries(['angle','carved','heat','fired','tint','rows'].map(k=>[k,uniform(k)]));
 const buf=gl.createBuffer(),indices=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 for(const [name,len,offset] of [['ring',4,0],['normal',3,16]]){
  const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,len,gl.FLOAT,false,28,offset);
 }
 for(const [id,name] of ['carving','liquid'].entries()){
  gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,id?gl.CLAMP_TO_EDGE:gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(uniform(name),id);
 }
 let key='',design='',count=0;
 function lathe(o){
  const r=o.radii,h=o.height,wall=Math.min(6.5,1040/h),rings=[];
  const radius=i=>r[Math.min(32,Math.max(0,i))];
  function sample(t){
   const i=Math.floor(t),f=t-i,a=radius(i-1),b=radius(i),c=radius(i+1),d=radius(i+2);
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*b-3*c+d-a)));
  }
  rings.push([0,h,1,-1],[r[32]-2,h,1,-1]);
  for(let i=96;i>=0;i--)rings.push([sample(i/3),h*i/96,i/96,1]);
  for(let i=1;i<=10;i++){
   const a=i*Math.PI/10;rings.push([r[0]-wall*(1-Math.cos(a))/2,-wall*Math.sin(a)/2,0,Math.cos(a)]);
  }
  for(let i=1;i<92;i+=2)rings.push([sample(i/3)-wall,h*i/96,i/96,-1]);
  rings.push([0,h*.95,.95,-1]);
  const segments=128,verts=new Float32Array(rings.length*(segments+1)*7),idx=[];
  let k=0;
  rings.forEach(([rad,y,v,side],i)=>{
   const prev=rings[Math.max(0,i-1)],next=rings[Math.min(i+1,rings.length-1)];
   const nx=prev[1]-next[1],ny=next[0]-prev[0],mag=Math.hypot(nx,ny)||1;
   for(let j=0;j<=segments;j++){
    verts[k++]=rad;verts[k++]=y;verts[k++]=j/segments;verts[k++]=v;verts[k++]=nx/mag;verts[k++]=ny/mag;verts[k++]=side;
    if(i&&j&&count===0){const p=i*(segments+1)+j,q=p-segments-1;idx.push(q-1,p-1,p,q-1,p,q)}
   }
  });
  if(!count){count=idx.length;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW)}
  gl.bufferData(gl.ARRAY_BUFFER,verts,gl.DYNAMIC_DRAW);
 }
 function engrave(o){
  const tile=document.createElement('canvas');tile.width=1024;tile.height=512;
  const p=tile.getContext('2d');p.fillStyle='black';p.fillRect(0,0,1024,512);
  const middle=o.form<2?215:317,height=o.form<2?137:101;
  p.translate(0,middle);p.scale(1,height/100);p.lineCap='round';p.lineJoin='round';
  function stroke(d,w=3){
   const path=new Path2D(d);
   for(const [color,width] of [['#383838',w+4],['#929292',w+1],['white',w*.55]]){
    p.strokeStyle=color;p.lineWidth=width;p.stroke(path);
   }
  }
  for(const y of [-96,-87,87,96])stroke('M0 '+y+'h1024',2);
  function petals(n,size){
   p.save();p.scale(size,size);
   for(let j=0;j<n;j++){p.rotate(Math.PI*2/n);stroke('M0 0 Q-28 -30 0 -52 Q28 -30 0 0 M0 -9V-35',3)}
   p.restore();
  }
  for(let i=0;i<8;i++){
   p.save();p.translate(64+i*128,0);
   if(o.pattern===0){
    stroke('M-63 63Q-45 -34 0 -73Q45 -34 63 63Q0 78 -63 63Z M-43 50Q-27 -18 0 -52Q27 -18 43 50 Q0 11 -43 50 M0 -39V25');
    for(const sign of [-1,1]){p.save();p.scale(sign,1);stroke('M4 20Q12 -14 17 -10 M9 46Q34 37 30 56',2);p.restore()}
   }else if(o.pattern===1){
    stroke('M-64 0C-28 -132 35 -61 48 -3Q56 15 64 0 M-62 0Q-44 99 31 51Q58 26 20 41Q0 52 -9 69');
    petals(6,.82);
   }else if(o.pattern===2){
    for(let j=-1;j<2;j++)for(let m=0;m<3;m++){p.save();p.translate(0,j*43+m*9);stroke('M-64 0Q-32 -38 0 0T64 0',2);p.restore()}
   }else if(o.pattern===3){
    stroke('M-64 20H27C84 20 59 -33 34 -19C15 -87 -46 -54 -33 -15C-66 -33 -68 8 -43 8H19C43 8 24 -20 12 -7 M-64 36H64 M-14 51Q26 44 18 62Q10 73 4 59 M27 20H64');
   }else{
    stroke('M-64 0Q-12 75 64 0 M-28 27L-14 -22 M14 24L44 -40 M-18 11Q-54 5 -48 -32Q-18 -18 -18 11');
    p.translate(-11,-29);petals(5,.72);p.translate(53,-13);petals(5,.38);
   }
   p.restore();
  }
  gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);
 }
 const liquid=new Uint8Array(65*33*4);
 return (ctx,o,done,angle,color,levels)=>{
  if(gl.isContextLost())return false;
  const id=o.height+':'+o.radii.join();
  if(id!==key){lathe(o);key=id}
  const motif=o.form+':'+o.pattern;
  if(motif!==design){engrave(o);design=motif}
  for(let row=0;row<33;row++)for(let col=0;col<=64;col++)
   liquid[(row*65+col)*4]=Math.round(levels[row*64+col%64]*255);
  gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,65,33,0,gl.RGBA,gl.UNSIGNED_BYTE,liquid);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(u.angle,angle);gl.uniform1f(u.rows,o.height*1.8);
  gl.uniform1f(u.fired,done?1:0);gl.uniform1f(u.heat,o.hot>1?1:0);
  gl.uniform1f(u.carved,o.carve);
  gl.uniform3fv(u.tint,color.match(/\w\w/g).map(x=>parseInt(x,16)/255));
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  ctx.drawImage(surface,-180,-35,360,360);return true;
 };
}
