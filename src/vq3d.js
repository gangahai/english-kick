/* האצטדיון התלת־ממדי של "ברצלונה של אורחי".
   בנייה: ראו src/README.md. התוצר הוא vq3d.js בתיקייה הראשית. */
import * as T from "three";
import {EffectComposer} from "three/examples/jsm/postprocessing/EffectComposer.js";
import {RenderPass} from "three/examples/jsm/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "three/examples/jsm/postprocessing/OutputPass.js";

const GW=5.6, GH=2.55, GD=1.7, BALL=new T.Vector3(.25,.2,4.6), HOME=new T.Vector3(-1.05,0,6), CAMZ=13;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, lerp=T.MathUtils.lerp, clamp=T.MathUtils.clamp, rnd=(a,b)=>a+Math.random()*(b-a);
const cv=(w,h)=>{ const c=document.createElement("canvas"); c.width=w; c.height=h; return c; };
const tex=(c,srgb=true)=>{ const t=new T.CanvasTexture(c); if(srgb) t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t; };

/* תבנית כדור אמיתית: 12 מחומשים ו-20 משושים, לפי המרכז הקרוב ביותר */
function ballTextures(){
  const ico=new T.IcosahedronGeometry(1,0).attributes.position, P=[], H=[];
  for(let i=0;i<ico.count;i++){ const v=new T.Vector3().fromBufferAttribute(ico,i); if(!P.some(p=>p.distanceTo(v)<.01)) P.push(v); }
  for(let i=0;i<ico.count;i+=3){ const v=new T.Vector3(); for(let k=0;k<3;k++) v.add(new T.Vector3().fromBufferAttribute(ico,i+k)); H.push(v.normalize()); }
  const W=512,h=256,c=cv(W,h),b=cv(W,h),g=c.getContext("2d"),q=b.getContext("2d"),D=g.createImageData(W,h),E=q.createImageData(W,h),d=new T.Vector3();
  for(let y=0;y<h;y++) for(let x=0;x<W;x++){
    const u=x/W*Math.PI*2, v=y/h*Math.PI; d.set(-Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v));
    let a=-9,a2=-9,pi=-1,pent=false;
    P.forEach((p,i)=>{ const s=p.dot(d)-.011; if(s>a){ a2=a; a=s; pi=i; pent=true; } else if(s>a2) a2=s; });
    H.forEach(p=>{ const s=p.dot(d); if(s>a){ a2=a; a=s; pent=false; } else if(s>a2) a2=s; });
    const e=clamp((a-a2)/.022,0,1), o=(y*W+x)*4, col=pent?(pi%2?[150,18,58]:[24,66,178]):[246,247,252], s=.32+.68*e;
    D.data[o]=col[0]*s; D.data[o+1]=col[1]*s; D.data[o+2]=col[2]*s; D.data[o+3]=255; E.data[o]=E.data[o+1]=E.data[o+2]=255*Math.sqrt(e); E.data[o+3]=255;
  }
  g.putImageData(D,0,0); q.putImageData(E,0,0); return [tex(c),tex(b,false)];
}
function grassTexture(){
  const c=cv(1024,1024), g=c.getContext("2d");
  for(let i=0;i<8;i++){ g.fillStyle=i%2?"#2c7f3b":"#246d32"; g.fillRect(0,i*128,1024,128); }
  for(let i=0;i<90000;i++){ g.fillStyle=`hsla(${rnd(95,135)},${rnd(35,60)}%,${rnd(14,42)}%,.35)`; g.fillRect(Math.random()*1024,Math.random()*1024,1,rnd(2,6)); }
  const t=tex(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(5,5); return t;
}
function glow(inner="rgba(255,255,255,1)",mid="rgba(190,215,255,.35)"){
  const c=cv(128,128), g=c.getContext("2d"), r=g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0,inner); r.addColorStop(.25,mid); r.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=r; g.fillRect(0,0,128,128); return tex(c);
}
function boardTexture(){
  const c=cv(2048,96), g=c.getContext("2d"); g.fillStyle="#04060f"; g.fillRect(0,0,2048,96);
  g.textBaseline="middle"; g.font="700 64px Bungee, Rubik, sans-serif"; let x=24;
  for(const [t,col] of [["ברצלונה של אורחי","#ffcf4a"],["VISCA BARÇA","#ff4d7e"],["ENGLISH KICK","#6d9dff"],["11 WORDS · 11 PLAYERS","#ffffff"]]){ g.fillStyle=col; g.fillText(t,x,52); x+=g.measureText(t).width+70; if(x>1950) break; }
  g.fillStyle="rgba(0,0,0,.35)"; for(let y=0;y<96;y+=4) g.fillRect(0,y,2048,1.3);
  const t=tex(c); t.wrapS=T.RepeatWrapping; return t;
}

export function create(base){
  const canvas=document.createElement("canvas"); canvas.className="vq3d"; canvas.setAttribute("aria-hidden","true");
  const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.05;
  const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S=new T.Scene(); S.background=new T.Color("#050816"); S.fog=new T.Fog("#0b1533",24,90);
  const cam=new T.PerspectiveCamera(50,1,.1,200), look=new T.Vector3(), camAt=new T.Vector3(0,2.35,CAMZ);
  const load=(n)=>new Promise((ok,no)=>new T.TextureLoader().load(base+n,t=>{ t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; ok(t); },undefined,no));

  S.add(new T.HemisphereLight("#cfe0ff","#17401f",1.05));
  const key=new T.DirectionalLight("#fff4dc",2.2); key.position.set(-9,14,12); S.add(key);
  const rim=new T.DirectionalLight("#86a8ff",1.7); rim.position.set(9,9,-8); S.add(rim);

  /* דשא וקווים */
  const ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({map:grassTexture(),roughness:.86})); ground.rotation.x=-Math.PI/2; S.add(ground);
  const chalk=new T.MeshBasicMaterial({color:"#dfe9e2",transparent:true,opacity:.8});
  const line=(x,z,w,d)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,d),chalk); m.rotation.x=-Math.PI/2; m.position.set(x,.012,z); S.add(m); };
  line(0,0,60,.11); line(-4.7,1.5,.1,3); line(4.7,1.5,.1,3); line(0,3,9.5,.1); line(-10,4.3,.1,8.6); line(10,4.3,.1,8.6);
  const spot=new T.Mesh(new T.CircleGeometry(.13,20),chalk); spot.rotation.x=-Math.PI/2; spot.position.set(BALL.x,.013,BALL.z); S.add(spot);
  /* גבעולים אמיתיים ליד המצלמה */
  const NB=16000, bg=new T.BufferGeometry(); bg.setAttribute("position",new T.Float32BufferAttribute([-.007,0,0,.007,0,0,.006,.05,.01],3)); bg.setAttribute("normal",new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  const blades=new T.InstancedMesh(bg,new T.MeshBasicMaterial({side:T.DoubleSide}),NB), M=new T.Object3D(), C=new T.Color();
  for(let i=0;i<NB;i++){ M.position.set(rnd(-4.2,4.2),0,rnd(2,10.8)); M.rotation.set(rnd(-.4,.4),rnd(0,6.3),rnd(-.4,.4)); M.scale.setScalar(rnd(.6,1.25)); M.updateMatrix(); blades.setMatrixAt(i,M.matrix); blades.setColorAt(i,C.setHSL(rnd(.28,.37),rnd(.4,.6),rnd(.13,.27))); }
  S.add(blades);

  /* שער ורשת */
  const white=new T.MeshStandardMaterial({color:"#ffffff",roughness:.25,metalness:.1,emissive:"#8f9cc4",emissiveIntensity:.28});
  const bar=(a,b,r=.065)=>{ const v=b.clone().sub(a), m=new T.Mesh(new T.CylinderGeometry(r,r,v.length()+(r>.05?r:0),14),white); m.position.copy(a).addScaledVector(v,.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()); S.add(m); };
  const V=(x,y,z)=>new T.Vector3(x,y,z), hw=GW/2;
  bar(V(-hw,0,0),V(-hw,GH,0)); bar(V(hw,0,0),V(hw,GH,0)); bar(V(-hw,GH,0),V(hw,GH,0));
  for(const s of [-1,1]){ bar(V(s*hw,GH,0),V(s*hw,GH*.96,-.7),.025); bar(V(s*hw,GH*.96,-.7),V(s*hw,0,-GD),.025); }
  const NX=30, NY=20, nodes=[];
  for(let j=0;j<=NY;j++){ const t=j/NY, top=.28; for(let i=0;i<=NX;i++){ const x=-hw+GW*i/NX; let y,z; if(t<top){ y=GH-(t/top)*.1; z=-.7*t/top; } else { const u=(t-top)/(1-top); y=GH*.96*(1-u); z=lerp(-.7,-GD,u); } nodes.push(x,y,z); } }
  const idx=[]; for(let j=0;j<=NY;j++) for(let i=0;i<=NX;i++){ const k=j*(NX+1)+i; if(i<NX) idx.push(k,k+1); if(j<NY) idx.push(k,k+NX+1); }
  const netG=new T.BufferGeometry(), netP=new Float32Array(nodes); netG.setAttribute("position",new T.BufferAttribute(netP,3)); netG.setIndex(idx);
  const net=new T.LineSegments(netG,new T.LineBasicMaterial({color:"#e9efff",transparent:true,opacity:.42})); net.frustumCulled=false; S.add(net);
  const sp=[]; for(const s of [-1,1]) for(let k=0;k<=9;k++){ const y=GH*.96*k/9, z=-lerp(GD,.7,k/9); sp.push(s*hw,y,0,s*hw,y,z); const zz=-GD*k/9, yy=zz>-.7?GH:GH*.96*(1-(-zz-.7)/(GD-.7)); sp.push(s*hw,0,zz,s*hw,yy,zz); }
  const sg=new T.BufferGeometry(); sg.setAttribute("position",new T.Float32BufferAttribute(sp,3)); S.add(new T.LineSegments(sg,net.material));
  const netHit={x:0,y:1,age:9}; let netStill=false;
  function updateNet(dt){ netHit.age+=dt; const a=netHit.age; if(a>2.2){ if(netStill) return; netStill=true; } else netStill=false; const amp=a>2.2?0:.75*Math.exp(-a*2.3)*Math.cos(a*9);
    for(let i=0;i<netP.length;i+=3){ const dx=nodes[i]-netHit.x, dy=nodes[i+1]-netHit.y; netP[i+2]=nodes[i+2]-amp*Math.exp(-(dx*dx+dy*dy)*1.5); } netG.attributes.position.needsUpdate=true; }

  /* שלטי לד */
  const led=boardTexture(), ledM=new T.MeshBasicMaterial({map:led,toneMapped:false,color:new T.Color(1.15,1.15,1.15)});
  const lb=new T.Mesh(new T.PlaneGeometry(32,.62),ledM); lb.position.set(0,.33,-3.4); S.add(lb); led.repeat.x=2.4;

  /* יציעים, זרקורים, הבזקים */
  const crowdU={t:{value:0},cheer:{value:0},map:{value:null}};
  const crowdM=new T.ShaderMaterial({uniforms:crowdU,side:T.BackSide,vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform sampler2D map;uniform float t,cheer;varying vec2 u;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    void main(){vec2 p=vec2(u.x*1.6+.2,u.y);float m=mod(floor(p.x),2.);p.x=fract(p.x);if(m>.5)p.x=1.-p.x;
     vec2 c=floor(vec2(u.x*420.,u.y*62.));float r=h(c);float seat=smoothstep(.0,.05,u.y)*(1.-smoothstep(.66,.74,u.y));
     p.y+=sin(t*(5.+r*6.)+r*40.)*(.0009+.006*cheer)*seat;
     vec3 k=texture2D(map,p).rgb;k=pow(k,vec3(.86))*mix(1.35,2.,cheer);
     vec2 q=fract(vec2(u.x*420.,u.y*62.))-.5;float f=step(.9965-.022*cheer,h(c+floor(t*7.)))*seat*smoothstep(.34,.05,length(q*vec2(1.,.75)));k+=vec3(.9,.95,1.)*f*1.6;
     gl_FragColor=vec4(k,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  const bowl=new T.Mesh(new T.CylinderGeometry(24,24,13.5,96,1,true,Math.PI*.5,Math.PI),crowdM); bowl.position.set(0,6,12); S.add(bowl);
  const gl=glow(), flares=[]; for(const x of [-15,-5.2,5.2,15]){ const s=new T.Sprite(new T.SpriteMaterial({map:gl,blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:.75})); s.position.set(x*.62,11.2,-10.5); s.scale.setScalar(4.5); S.add(s); flares.push(s); }
  const beamC=cv(64,256), bx=beamC.getContext("2d"), gr=bx.createLinearGradient(0,0,0,256); gr.addColorStop(0,"rgba(190,212,255,.55)"); gr.addColorStop(1,"rgba(190,212,255,0)"); bx.fillStyle=gr; bx.beginPath(); bx.moveTo(26,0); bx.lineTo(38,0); bx.lineTo(64,256); bx.lineTo(0,256); bx.fill();
  const beamT=tex(beamC), beams=[]; for(const [x,r] of [[-8,.42],[-3,.16],[3,-.16],[8,-.42]]){ const m=new T.Mesh(new T.PlaneGeometry(5.5,19),new T.MeshBasicMaterial({map:beamT,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,fog:false})); m.geometry.translate(0,-9.5,0); m.position.set(x*1.25,16,-9); m.rotation.z=r; m.userData.r=r; S.add(m); beams.push(m); }

  /* כדור */
  const [bt,bb]=ballTextures(), ball=new T.Mesh(new T.SphereGeometry(.2,40,28),new T.MeshPhysicalMaterial({map:bt,bumpMap:bb,bumpScale:1.2,roughness:.32,clearcoat:.7,clearcoatRoughness:.25})); S.add(ball);
  const blob=tex((()=>{ const c=cv(128,128),g=c.getContext("2d"),r=g.createRadialGradient(64,64,4,64,64,62); r.addColorStop(0,"rgba(0,8,4,.75)"); r.addColorStop(1,"rgba(0,8,4,0)"); g.fillStyle=r; g.fillRect(0,0,128,128); return c; })());
  const shade=(w,d)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false})); m.rotation.x=-Math.PI/2; m.position.y=.02; S.add(m); return m; };
  const bs=shade(.75,.5), ks=shade(2,.8), ss=shade(1.5,.7);
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow("rgba(255,240,190,1)","rgba(255,170,50,.4)"),blending:T.AdditiveBlending,depthWrite:false,opacity:0})); halo.scale.setScalar(1.5); S.add(halo);
  /* שובל */
  const NT=90, tp=new Float32Array(NT*3).fill(-99), ta=new Float32Array(NT), tv=[]; for(let i=0;i<NT;i++) tv.push(new T.Vector3());
  const tg=new T.BufferGeometry(); tg.setAttribute("position",new T.BufferAttribute(tp,3)); tg.setAttribute("a",new T.BufferAttribute(ta,1));
  const trU={map:{value:gl},c1:{value:new T.Color("#9dc0ff")},c2:{value:new T.Color("#2b5cff")},s:{value:1},px:{value:1}};
  const trail=new T.Points(tg,new T.ShaderMaterial({uniforms:trU,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:"attribute float a;varying float v;uniform float s,px;void main(){v=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=a<=0.?0.:px*s*(.35+.65*a)/-p.z;}",fragmentShader:"uniform sampler2D map;uniform vec3 c1,c2;varying float v;void main(){gl_FragColor=vec4(mix(c2,c1,v)*texture2D(map,gl_PointCoord).a*v*.62,1.);}"})); trail.frustumCulled=false; S.add(trail); let ti=0;
  /* קונפטי */
  const NC=calm?0:260, conf=new T.InstancedMesh(new T.PlaneGeometry(.11,.07),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),Math.max(1,NC)), cp=[]; conf.frustumCulled=false; conf.visible=false;
  for(let i=0;i<NC;i++){ cp.push({p:new T.Vector3(),v:new T.Vector3(),r:new T.Vector3(),w:new T.Vector3()}); conf.setColorAt(i,C.set(["#2f66ff","#d41c55","#ffcf4a","#ffffff"][i%4])); } S.add(conf); let confT=9;
  function burst(){ if(!NC) return; confT=0; conf.visible=true; cp.forEach((c,i)=>{ const s=i%2?1:-1; c.p.set(s*(hw+.6),.4,rnd(-.4,.8)); c.v.set(-s*rnd(.3,3.6),rnd(5,10),rnd(.2,3.5)); c.r.set(rnd(0,6),rnd(0,6),0); c.w.set(rnd(-9,9),rnd(-9,9),0); }); }

  /* שחקנים מצוירים */
  const tx={}; const actor=(z,h)=>{ const m=new T.Mesh(new T.PlaneGeometry(1,1).translate(0,.5,0),new T.MeshBasicMaterial({transparent:true,alphaTest:.04,depthWrite:false,fog:false})); m.position.z=z; m.userData={h,flip:1,sq:0}; S.add(m); return m; };
  const keeper=actor(.25,2.0), hero=actor(HOME.z,1.75); keeper.renderOrder=2; ball.renderOrder=3; hero.renderOrder=4;
  function pose(m,n,h,flip=1){ const t=tx[n]; if(!t) return; if(m.material.map!==t){ m.material.map=t; m.material.needsUpdate=true; } const a=t.image.width/t.image.height; m.userData.h=h; m.userData.a=a; m.userData.flip=flip; }
  const size=(m,sx=1,sy=1)=>m.scale.set(m.userData.h*m.userData.a*m.userData.flip*sx,m.userData.h*sy,1);

  const comp=new EffectComposer(R), bloom=new UnrealBloomPass(new T.Vector2(2,2),.42,.55,.86); comp.addPass(new RenderPass(S,cam)); comp.addPass(bloom); comp.addPass(new OutputPass());
  let low=0, W=0, H=0;
  function resize(){ W=innerWidth; H=innerHeight; const as=W/H, pr=low?Math.min(devicePixelRatio||1,low>1?.8:1.25):Math.min(devicePixelRatio||1,2,Math.max(1,Math.sqrt(2.6e6/(W*H)))); R.setPixelRatio(pr); R.setSize(W,H,false); comp.setPixelRatio(pr); comp.setSize(W,H);
    const tv=Math.max(.35,.236/as); cam.fov=2*Math.atan(tv)*180/Math.PI; cam.aspect=as; cam.setViewOffset(W,H,0,H*(as<.8?.185:.1),W,H); cam.updateProjectionMatrix(); trU.px.value=H*pr/(2*tv)*.62; }
  addEventListener("resize",()=>{ if(on) resize(); });

  /* קליעה למטרה: אותיות תלויות בשער, וכל פגיעה נכונה מנפצת אחת */
  const AB=new T.Vector3(.42,.2,6.75), AH=new T.Vector3(-.3,0,7);
  let aim=false, plates=[], fly=null, back=0, kickT=9;
  const pShape=(()=>{ const s=new T.Shape(), a=.5, r=.13; s.moveTo(-a+r,-a); s.lineTo(a-r,-a); s.quadraticCurveTo(a,-a,a,-a+r); s.lineTo(a,a-r); s.quadraticCurveTo(a,a,a-r,a); s.lineTo(-a+r,a); s.quadraticCurveTo(-a,a,-a,a-r); s.lineTo(-a,-a+r); s.quadraticCurveTo(-a,-a,-a+r,-a); return s; })();
  const pGeo=new T.ExtrudeGeometry(pShape,{depth:.07,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:3,curveSegments:6});
  const pSide=new T.MeshStandardMaterial({color:"#ffcf4a",metalness:.55,roughness:.3,emissive:"#7a4d00",emissiveIntensity:.5}), rope=new T.MeshBasicMaterial({color:"#dfe6ff"}), ropeG=new T.CylinderGeometry(.012,.012,1,6).translate(0,.5,0);
  const pTex={}; function letterTex(l){ if(pTex[l]) return pTex[l]; const c=cv(256,256), g=c.getContext("2d"), q=g.createLinearGradient(0,0,0,256); q.addColorStop(0,"#ffffff"); q.addColorStop(1,"#cfdcff"); g.fillStyle=q; g.fillRect(0,0,256,256);
    g.fillStyle="#1c4fc4"; g.fillRect(0,0,256,17); g.fillStyle="#a3123f"; g.fillRect(0,239,256,17); g.fillStyle="#0c1430"; g.font="700 186px Andika, Rubik, sans-serif"; g.textAlign="center"; g.textBaseline="alphabetic"; g.fillText(l,128,/[gjpqy]/.test(l)?160:184);
    const t=tex(c); t.offset.set(.5,.5); return pTex[l]=t; }
  function clearPlates(){ plates.forEach(p=>{ S.remove(p.g); p.face.dispose(); }); plates=[]; }
  function setPlates(ls){ clearPlates(); const n=ls.length, cols=n<=6?3:n<=8?4:5, w=5.2/cols, s=Math.min(w*.84,1.02);
    ls.forEach((l,i)=>{ const c=i%cols, row=Math.floor(i/cols), inRow=Math.min(cols,n-row*cols), g=new T.Group(), face=new T.MeshStandardMaterial({map:letterTex(l),emissive:"#ffffff",emissiveMap:letterTex(l),emissiveIntensity:.34,roughness:.35});
      const m=new T.Mesh(pGeo,[face,pSide]); m.position.y=-s/2; m.scale.set(s,s,1); g.add(m);
      const y=(row?.62:1.83)+s/2; g.position.set((c-(inRow-1)/2)*w,y,.12+row*.05);
      if(!row) for(const k of [-1,1]){ const q=new T.Mesh(ropeG,rope); q.position.set(k*s*.3,0,.03); q.scale.y=Math.max(.05,GH-y); g.add(q); }
      S.add(g); plates.push({g,face,y,s,on:true,age:-i*.055,sw:0,bad:0,hint:false}); }); }
  const mid=p=>new T.Vector3(p.g.position.x,p.y-p.s/2,p.g.position.z);
  /* שברים */
  const NS=calm?0:120, sh=new T.InstancedMesh(new T.CircleGeometry(.09,3),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),Math.max(1,NS)), sv=[]; sh.frustumCulled=false; let si=0;
  for(let i=0;i<NS;i++){ sv.push({p:new T.Vector3(0,-9,0),v:new T.Vector3(),r:new T.Vector3(),w:new T.Vector3(),a:9,k:1}); sh.setColorAt(i,C.set(["#ffffff","#dfe8ff","#6d9dff","#ffcf4a"][i%4])); M.position.set(0,-9,0); M.scale.setScalar(.001); M.updateMatrix(); sh.setMatrixAt(i,M.matrix); } S.add(sh);
  function shatter(p){ const c=mid(p); for(let i=0;i<(NS?34:0);i++){ const q=sv[si=(si+1)%NS]; q.p.set(c.x+rnd(-.42,.42)*p.s,c.y+rnd(-.42,.42)*p.s,c.z+.1); q.v.set((q.p.x-c.x)*rnd(4,8),(q.p.y-c.y)*rnd(4,8)+rnd(.5,2.5),rnd(-2.5,3)); q.r.set(rnd(0,6),rnd(0,6),rnd(0,6)); q.w.set(rnd(-12,12),rnd(-12,12),0); q.a=0; q.k=rnd(.6,1.7); } }
  function stepAim(dt,raw){ kickT+=raw;
    plates.forEach((p,i)=>{ p.age+=raw; const e=p.age<=0?0:Math.min(1,p.age/.5), d=calm?0:Math.pow(1-e,3)*2.6; p.g.position.y=p.y+d; p.sw*=Math.exp(-raw*2.2); p.g.rotation.x=calm?0:Math.sin(time*1.7+i*1.3)*.035+Math.sin(p.age*9)*p.sw; p.g.rotation.z=calm?0:Math.sin(time*1.1+i)*.012;
      p.bad=Math.max(0,p.bad-raw*1.6); const k=p.hint?.5+.5*Math.sin(time*7):0; p.face.color.setRGB(1,1-p.bad*.85-k*.3,1-p.bad*.8-k*.88); p.face.emissive.copy(p.face.color); p.face.emissiveIntensity=.34+k*.2; p.g.scale.setScalar(1+k*.05); });
    if(fly){ const s=fly; s.t+=dt; const f=Math.min(1,s.t/s.d); ball.position.lerpVectors(AB,s.to,f); ball.position.y+=Math.sin(f*Math.PI)*.5; ball.position.x+=Math.sin(f*Math.PI)*s.bend;
      if(f>=1){ fly=null; const p=s.p; if(s.good){ p.on=false; p.g.visible=false; shatter(p); shake=calm?0:.07; plates.forEach(o=>{ if(o.on) o.sw=Math.max(o.sw,.12); }); }
          else { p.bad=1; p.sw=.4; }
        free=true;
        if(s.last){ netHit.x=s.to.x; netHit.y=s.to.y; netHit.age=0; bv.set(0,-.4,-3.2); cheer=1; shake=calm?0:.2; if(!calm){ slow=slowTo=.35; setTimeout(()=>{ slowTo=1; },420); zoomTo=1; } burst(); mood="goal"; moodT=0; }
        else { bv.set(rnd(-1.5,1.5),1.2,s.good?-5:5); back=.2; }
        s.res(); } }
    else if(back>0){ back-=raw; if(back<=0) spotBall(); }
    if(mood!=="goal"&&kickT>.34&&hero.material.map===tx.b_kick) pose(hero,"b_ready",1.75);
    if(NS){ sv.forEach((q,i)=>{ if(q.a>1.3) return; q.a+=dt; q.v.y-=9*dt; q.p.addScaledVector(q.v,dt); if(q.p.y<.02){ q.p.y=.02; q.v.set(0,0,0); } else q.r.addScaledVector(q.w,dt); M.position.copy(q.p); M.rotation.set(q.r.x,q.r.y,q.r.z); M.scale.setScalar(q.a>1.3?.001:q.k*Math.min(1,(1.3-q.a)*3)); M.updateMatrix(); sh.setMatrixAt(i,M.matrix); }); sh.instanceMatrix.needsUpdate=true; } }
  function spotBall(){ free=false; back=0; bv.set(0,0,0); ball.position.copy(AB); prev.copy(AB); }

  /* מצב המשחק */
  let on=false, last=0, time=0, slow=1, slowTo=1, cheer=0, shake=0, shot=null, mood="idle", moodT=0, zoom=0, zoomTo=0, fireOn=false; const tgt=new T.Vector3(), prev=new T.Vector3();
  const bv=new T.Vector3(); let free=false;
  function reset(fire){ aim=false; fly=null; back=0; clearPlates(); keeper.visible=ks.visible=true; spot.position.set(BALL.x,.013,BALL.z); shot=null; free=false; mood="idle"; moodT=0; slowTo=slow=1; zoomTo=0; fireOn=!!fire; ball.position.copy(BALL); ball.scale.setScalar(1); keeper.position.set(0,0,.25); keeper.rotation.z=0; hero.position.copy(HOME); hero.rotation.z=0; pose(keeper,"k_idle",1.95); pose(hero,"b_ready",1.75); ta.fill(0); trU.c1.value.set(fire?"#ff9a2e":"#cfe0ff"); trU.c2.value.set(fire?"#e02a08":"#2b5cff"); trU.s.value=fire?1.35:.9; }
  /* נכנסים לאימון: בלי שוער, הבועט קרוב למצלמה כדי שלא יסתיר את האותיות */
  function range(ls){ reset(false); aim=true; keeper.visible=ks.visible=false; hero.position.copy(AH); spotBall(); spot.position.set(AB.x,.013,AB.z); setPlates(ls); }
  function hit(i,good,last){ return new Promise(res=>{ const p=plates[i]; if(!p||!p.on) return res(); spotBall(); plates.forEach(o=>o.hint=false); fly={p,good,last,t:0,d:.23,to:mid(p),bend:rnd(-.35,.35),res}; kickT=0; pose(hero,"b_kick",1.75); api.onKick&&api.onKick(.4); }); }
  /* מרכז האות וגודלה על המסך, לכפתור השקוף שמעליה */
  function where(i){ const p=plates[i], c=mid(p), a=c.clone().project(cam), b=c.clone().add(V(p.s/2,0,0)).project(cam); return {x:(a.x+1)/2*W,y:(1-a.y)/2*H,r:(b.x-a.x)/2*W}; }
  /* good=גול. power 0..1. מחזיר Promise שנפתר ברגע הפגיעה */
  function shoot(good,power=.5){
    return new Promise(res=>{ const side=Math.random()<.5?-1:1, high=Math.random()<.6;
      shot={good,side,t:0,res,run:calm?.05:.42,fly:lerp(.62,.4,power),kicked:false,hit:false,bend:rnd(.5,1.3)*-side,power};
      tgt.set(side*(good?hw*.8:hw*.56),good?(high?GH*.78:.55):1.25,good?-.9:.35); });
  }
  function stepShot(dt){ const s=shot; s.t+=dt;
    if(s.t<s.run){ const k=ease(s.t/s.run); pose(hero,"b_run",1.75); hero.position.lerpVectors(HOME,V(BALL.x-.38,0,BALL.z+.5),k); hero.position.y=Math.abs(Math.sin(s.t*22))*.09; hero.rotation.z=Math.sin(s.t*22)*.045; return; }
    if(!s.kicked){ s.kicked=true; pose(hero,"b_kick",1.75); hero.position.set(BALL.x-.38,0,BALL.z+.5); hero.rotation.z=0; shake=.05+.06*s.power; api.onKick&&api.onKick(s.power); }
    const f=(s.t-s.run)/s.fly;
    const kd=s.good?-s.side:s.side, kt=clamp((f-.28)/.62,0,1);
    if(kt>0){ pose(keeper,"k_dive",1.35,kd); const e=1-Math.pow(1-kt,2.2); keeper.position.x=kd*e*(s.good?1.35:1.05); keeper.position.y=Math.sin(kt*Math.PI*.62)*(s.good?.75:.62); keeper.rotation.z=-kd*lerp(-.15,.1,e); }
    if(f<1){ ball.position.lerpVectors(BALL,tgt,f); ball.position.x+=Math.sin(f*Math.PI)*s.bend; ball.position.y+=Math.sin(f*Math.PI)*.55; }
    else if(!s.hit){ s.hit=true; free=true; ball.position.copy(tgt);
      if(s.good){ netHit.x=tgt.x; netHit.y=tgt.y; netHit.age=0; bv.set(-s.side*.5,-.4,-1.1); cheer=1; shake=calm?0:.22; if(!calm){ slow=slowTo=.3; setTimeout(()=>{ slowTo=1; },480); zoomTo=1; } burst(); mood="goal"; moodT=0; }
      else { bv.set(-s.side*1.4,2.6,3.4); shake=calm?0:.12; mood="save"; moodT=0; }
      s.res(); shot=null; }
  }
  function frame(now){ if(!on) return; requestAnimationFrame(frame); const real=(now-last)/1000||.016, raw=Math.min(.1,real); last=now; slow=lerp(slow,slowTo,1-Math.exp(-raw*9)); const dt=raw*slow; time+=dt; moodT+=raw;
    prev.copy(ball.position); if(shot) stepShot(dt); if(aim) stepAim(dt,raw);
    if(free){ bv.y-=9.8*dt; ball.position.addScaledVector(bv,dt); if(ball.position.y<.2){ ball.position.y=.2; bv.y*=-.45; bv.x*=.8; bv.z*=.75; } if(mood==="goal"&&ball.position.z<-1.25&&ball.position.y<1.4){ ball.position.z=-1.25; bv.z=0; } }
    const mv=ball.position.distanceTo(prev); if(mv>0){ ball.rotation.x-=mv*2.6; ball.rotation.y+=mv*.8; } else ball.rotation.y+=dt*.25;
    for(let i=0;i<NT;i++) ta[i]=Math.max(0,ta[i]-dt*(fireOn?2.1:3)); if((shot&&shot.kicked)||fly||(!shot&&!free&&fireOn)){ const n=shot||fly?5:1; for(let k=0;k<n;k++){ const j=ti=(ti+1)%NT, q=fireOn?.09:.02; tv[j].lerpVectors(prev,ball.position,k/n); tp[j*3]=tv[j].x+rnd(-q,q); tp[j*3+1]=tv[j].y+rnd(-q,q)+(shot||fly?0:.12); tp[j*3+2]=tv[j].z; ta[j]=shot||fly?1:.55; } }
    if(fireOn) for(let i=0;i<NT;i++) tp[i*3+1]+=dt*.7; tg.attributes.position.needsUpdate=tg.attributes.a.needsUpdate=true;
    halo.position.copy(ball.position); halo.material.opacity=lerp(halo.material.opacity,fireOn?.8:0,.1);
    /* חיים בדמויות גם כשלא קורה כלום */
    if(!shot){ const b=Math.sin(time*2.6);
      if(mood==="idle"){ size(keeper,1+b*.012,1-b*.018); keeper.position.x=Math.sin(time*1.15)*.38; keeper.position.y=Math.max(0,Math.sin(time*5.2))*.045; keeper.rotation.z=Math.sin(time*1.15)*.03; size(hero,1-b*.008,1+b*.012); }
      else if(mood==="goal"){ if(moodT>.45){ pose(keeper,"k_sad",1.35); keeper.rotation.z=Math.sin(moodT*5)*.04; keeper.position.y=0; } size(keeper); if(moodT>.3){ pose(hero,"b_joy",1.95); hero.position.x=lerp(hero.position.x,aim?-.7:-1.0,.06); hero.position.y=Math.abs(Math.sin(moodT*5.2))*.42; const q=Math.cos(moodT*10.4)*.04; size(hero,1+q,1-q); } }
      else { if(moodT>.5){ pose(keeper,"k_save",2.35); keeper.rotation.z=0; keeper.position.y=Math.abs(Math.sin(moodT*6))*.16; ball.scale.setScalar(.001); } size(keeper); if(moodT>.45){ pose(hero,"b_sad",1.75); hero.position.y=0; } size(hero); } }
    else { size(keeper); size(hero); }
    for(const [m,s,w] of [[keeper,ks,1.9],[hero,ss,1.4]]){ s.position.x=m.position.x; s.position.z=m.position.z+.03; s.scale.setScalar(1-clamp(m.position.y,0,1)*.4); s.material.opacity=.9-clamp(m.position.y,0,1)*.5; }
    bs.position.x=ball.position.x; bs.position.z=ball.position.z+.03; const by=clamp(ball.position.y/2,0,1); bs.material.opacity=ball.scale.x<.5?0:1-by*.75; bs.scale.setScalar(1+by);
    updateNet(raw); cheer=Math.max(mood==="goal"?.35:0,cheer-raw*.4); crowdU.t.value=time; crowdU.cheer.value=calm?0:cheer; led.offset.x=(led.offset.x-raw*.035)%1;
    beams.forEach((b,i)=>{ b.rotation.z=b.userData.r+Math.sin(time*(.35+i*.07)+i*2)*(calm?0:.09+cheer*.16); b.material.opacity=.11+cheer*.2; }); flares.forEach((f,i)=>{ f.material.opacity=.62+Math.sin(time*2+i)*.05+cheer*.25; });
    if(conf.visible){ confT+=raw; cp.forEach((c,i)=>{ c.v.y-=7.5*dt; c.v.multiplyScalar(1-1.3*dt); if(c.v.y<-1.4) c.v.y=-1.4; c.p.addScaledVector(c.v,dt); if(c.p.y<.02) c.p.y=.02; else c.r.addScaledVector(c.w,dt); M.position.copy(c.p); M.rotation.set(c.r.x,c.r.y,0); M.scale.setScalar(1); M.updateMatrix(); conf.setMatrixAt(i,M.matrix); }); conf.instanceMatrix.needsUpdate=true; if(confT>6) conf.visible=false; }
    zoom=lerp(zoom,zoomTo,1-Math.exp(-raw*3.2)); shake*=Math.exp(-raw*7); const sw=calm?0:aim?.35:1; camAt.y=lerp(camAt.y,aim?(W/H<.8?3.4:2.95):2.35,calm?1:1-Math.exp(-raw*4));
    cam.position.set(camAt.x+Math.sin(time*.4)*.16*sw+rnd(-shake,shake),camAt.y+Math.sin(time*.31)*.06*sw+rnd(-shake,shake),camAt.z-zoom*1.1); look.set(cam.position.x*.6,cam.position.y,0); cam.lookAt(look);
    low?R.render(S,cam):comp.render(); perf(real); }
  let pf=0,pn=0; /* slow device: drop the glow and pixels within ~2 s, then once more if that was not enough */
  function perf(d){ if(low>1||document.hidden||d>1.5) return; pf+=d; pn++; if(pf>2){ if(pf/pn>1/24){ low=low?2:1; resize(); } pf=pn=0; } }

  const api={canvas,onKick:null,reset,shoot,range,hit,where,hint(i){ if(plates[i]) plates[i].hint=true; },get low(){ return !!low; },
    ready:Promise.all([load("pano.webp").then(t=>{ crowdU.map.value=t; }),...["k_idle","k_dive","k_save","k_sad","b_ready","b_run","b_kick","b_joy","b_sad"].map(n=>load(n+".webp").then(t=>{ tx[n]=t; }))]).then(()=>{ reset(); Object.values(tx).forEach(t=>R.initTexture(t)); if(crowdU.map.value) R.initTexture(crowdU.map.value); }),
    show(){ if(on) return; on=true; canvas.classList.add("on"); resize(); last=performance.now(); requestAnimationFrame(frame); },
    hide(){ on=false; canvas.classList.remove("on"); }, burst(){ burst(); cheer=1; }};
  document.body.prepend(canvas); return api;
}
