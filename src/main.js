import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
<canvas id="world"></canvas>
<div class="topbar"><b><i>РЖД</i> · 3D СТАНЦИЯ</b><span id="where">ПРИВОКЗАЛЬНАЯ ПЛОЩАДЬ</span></div>
<div class="hint" id="hint">Левый джойстик — движение · Правая часть экрана — обзор</div>
<div class="crosshair"></div>
<div class="joystick" id="stick"><div class="stick-knob" id="knob"></div></div>
<div class="lookzone" id="lookzone"></div>
<div class="actions"><button id="run">БЕГ</button><button id="jump">↑</button><button id="use">E</button></div>
<div class="toast" id="toast"></div>
<div class="start" id="start"><section><div class="logo">РЖД</div><h1>Железнодорожная станция</h1><p>Исследуй вокзал, платформы и большую железнодорожную инфраструктуру. Поездов на станции нет.</p><button id="enter">НАЧАТЬ ИГРУ</button><small>Для лучшей работы открой на телефоне в горизонтальном режиме.</small></section></div>
`;

const canvas = document.querySelector('#world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8999a8);
scene.fog = new THREE.FogExp2(0x8999a8, 0.0038);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.1, 420);

scene.add(new THREE.HemisphereLight(0xcbdced, 0x343b40, 1.75));
const sun = new THREE.DirectionalLight(0xffe6d2, 2.45);
sun.position.set(-55, 85, 38); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 1, far: 240 });
sun.shadow.bias = -0.00025;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9dbbd5, 0.65); fill.position.set(45, 28, -80); scene.add(fill);

function canvasTexture(draw, w = 512, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const asphaltTex = canvasTexture((ctx,w,h) => {
  ctx.fillStyle = '#42494e'; ctx.fillRect(0,0,w,h);
  for(let i=0;i<18000;i++){const x=Math.random()*w,y=Math.random()*h,v=45+Math.random()*65;ctx.fillStyle=`rgba(${v},${v+3},${v+5},${Math.random()*.22})`;ctx.fillRect(x,y,1+Math.random()*3,1+Math.random()*2)}
  for(let i=0;i<30;i++){ctx.strokeStyle=`rgba(180,195,205,${Math.random()*.08})`;ctx.lineWidth=1+Math.random()*3;ctx.beginPath();ctx.ellipse(Math.random()*w,Math.random()*h,8+Math.random()*35,2+Math.random()*10,Math.random(),0,Math.PI*2);ctx.stroke()}
});
const ballastTex = canvasTexture((ctx,w,h) => {
  ctx.fillStyle='#575b5c';ctx.fillRect(0,0,w,h);
  for(let i=0;i<10000;i++){const x=Math.random()*w,y=Math.random()*h,r=1+Math.random()*5,v=65+Math.random()*75;ctx.fillStyle=`rgb(${v},${v+2},${v+4})`;ctx.beginPath();ctx.ellipse(x,y,r,r*.65,Math.random(),0,Math.PI*2);ctx.fill()}
});
const mats = {
  concrete: new THREE.MeshStandardMaterial({ color:0x858d91, map:asphaltTex, roughness:.74, metalness:.04 }),
  platform: new THREE.MeshStandardMaterial({ color:0x999b98, roughness:.86 }),
  wall: new THREE.MeshStandardMaterial({ color:0xbfc6c9, roughness:.72 }),
  dark: new THREE.MeshStandardMaterial({ color:0x202a31, roughness:.58 }),
  red: new THREE.MeshStandardMaterial({ color:0xb71f2b, roughness:.48 }),
  glass: new THREE.MeshPhysicalMaterial({ color:0x638497, metalness:.35, roughness:.16, transparent:true, opacity:.82, clearcoat:.8 }),
  steel: new THREE.MeshStandardMaterial({ color:0x78858c, metalness:.78, roughness:.28 }),
  rail: new THREE.MeshStandardMaterial({ color:0x8d999c, metalness:.88, roughness:.22 }),
  rust: new THREE.MeshStandardMaterial({ color:0x70483b, metalness:.7, roughness:.42 }),
  yellow: new THREE.MeshStandardMaterial({ color:0xf0c83b, roughness:.75 }),
  wood: new THREE.MeshStandardMaterial({ color:0x76553d, roughness:.84 }),
  green: new THREE.MeshStandardMaterial({ color:0x355d43, roughness:1 }),
  leaf: new THREE.MeshStandardMaterial({ color:0x456b4b, roughness:1 }),
  white: new THREE.MeshStandardMaterial({ color:0xe5e8e7, roughness:.65 }),
  ballast: new THREE.MeshStandardMaterial({ color:0x85827b, map:ballastTex, roughness:1 }),
  brick: new THREE.MeshStandardMaterial({ color:0x77716b, roughness:.9 })
};
function box(w,h,d,mat,x,y,z,shadow=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;scene.add(m);return m;}
function cyl(rt,rb,h,mat,x,y,z,segments=12){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);m.position.set(x,y,z);m.castShadow=true;scene.add(m);return m;}
function line(a,b,r,mat){const d=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),7),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;scene.add(m);return m;}
function label(txt,x,y,z,w=10,h=2){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#18232b';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#fff';ctx.font='bold 104px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,512,130);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex}));s.position.set(x,y,z);s.scale.set(w,h,1);scene.add(s);return s;}

// A broad, wet station forecourt with layered paving and drainage details.
box(260,.65,150,mats.concrete,0,-.38,18,false);
for(let x=-118;x<=118;x+=12) box(.045,.012,138,mats.steel,x,-.045,18,false);
for(let z=-50;z<=88;z+=12) box(258,.012,.045,mats.steel,0,-.044,z,false);
// Rain-darkened puddle patches: subtle reflective planes, not mirror-like water.
const puddleMat = new THREE.MeshStandardMaterial({color:0x667984,metalness:.28,roughness:.13,transparent:true,opacity:.32});
for(let i=0;i<34;i++){const p=new THREE.Mesh(new THREE.CircleGeometry(1+Math.random()*3,24),puddleMat);p.rotation.x=-Math.PI/2;p.scale.y=.35+Math.random()*.6;p.position.set((Math.random()-.5)*210,-.045,Math.random()*115-42);scene.add(p);}
// Terminal building: layered facade, glazed entrance, red canopy and roofline.
box(66,14,18,mats.wall,0,6.6,-25);box(68,.7,18,mats.red,0,9.3,-25);box(69,.55,19,mats.dark,0,13.7,-25);
box(26,9.5,.38,mats.glass,0,6.4,-15.65);
for(let x=-12;x<=12;x+=4)box(.22,9,.35,mats.steel,x,6.4,-15.35);
box(29,.7,2.1,mats.red,0,11.25,-14.9);
for(let x=-31;x<=31;x+=5.2){if(Math.abs(x)<14)continue;box(4.1,5.6,.18,mats.dark,x,5.35,-15.7);box(3.82,5.28,.08,mats.glass,x,5.35,-15.58);}
for(let x=-9;x<=9;x+=3)box(1.05,4.2,.25,mats.dark,x,2.1,-15.25);
label('РЖД  ·  ВОКЗАЛ',-21,11,-15.3,14,2.8);label('КАССЫ  ·  ЗАЛ ОЖИДАНИЯ',0,8.1,-15.25,14,1.7);
// Large station clock on the right wing.
const clockFace=cyl(1.35,.08,.18,mats.white,25,9.4,-15.28,32);clockFace.rotation.x=Math.PI/2;
cyl(1.48,1.48,.08,mats.dark,25,9.4,-15.42,32).rotation.x=Math.PI/2;
box(.09,1.0,.07,mats.dark,25,9.72,-15.12);box(.72,.08,.07,mats.dark,25.25,9.4,-15.12);
// Entry stairs and accessibility ramps.
for(let i=0;i<5;i++)box(23-i*1.1,.22,.55,mats.platform,0,.12+i*.22,-12.1+i*.55,false);
for(const x of [-13,13]){line(new THREE.Vector3(x,0,-11),new THREE.Vector3(x,1.3,-8),.055,mats.steel);line(new THREE.Vector3(x,1.3,-8),new THREE.Vector3(x,1.3,-5),.055,mats.steel);}
// Plaza furniture, planters and detailed lamps.
function bench(x,z){for(let i=0;i<5;i++)box(3.8,.14,.22,mats.wood,x,1.05,z+i*.27);for(const xx of [x-1.35,x+1.35]){box(.16,1.15,.16,mats.dark,xx,.58,z+.48);box(.16,.16,1.55,mats.steel,xx,.35,z+.48);}}
function tree(x,z,s=1){cyl(.22*s,.34*s,3.2*s,mats.wood,x,1.6*s,z,9);for(let i=0;i<4;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry((1.35-i*.13)*s,1),mats.leaf);crown.position.set(x+(Math.random()-.5)*.6*s,3.2*s+i*.55*s,z+(Math.random()-.5)*.5*s);crown.castShadow=true;scene.add(crown);}}
function planter(x,z){box(4.5,.72,2.8,mats.dark,x,.36,z);for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(.55,1),mats.green);b.position.set(x-1.5+i*.5,1.05,z+(Math.random()-.5)*.7);b.scale.set(1,.7,1);scene.add(b);}}
for(const [x,z] of [[-45,3],[-18,9],[18,8],[46,3],[-65,23],[65,24]]){bench(x,z);planter(x,z+3);}
for(const [x,z] of [[-91,-3],[-78,20],[-56,35],[58,35],[80,18],[94,-4]])tree(x,z,.9+Math.random()*.35);
function lamp(x,z,height=9){cyl(.12,.18,height,mats.dark,x,height/2,z,10);line(new THREE.Vector3(x,height-.3,z),new THREE.Vector3(x+1.2,height+.3,z),.075,mats.dark);const glow=new THREE.Mesh(new THREE.BoxGeometry(1.1,.18,.42),new THREE.MeshStandardMaterial({color:0xffe8bf,emissive:0xffd18a,emissiveIntensity:1.1}));glow.position.set(x+1.1,height+.18,z);scene.add(glow);const l=new THREE.PointLight(0xffd8a5,.45,17);l.position.set(x+1,height,z);scene.add(l);}
for(let x=-105;x<=105;x+=30)lamp(x,15,9);
// A real-feeling railway corridor: four parallel tracks, ballast beds, sleepers and polished steel rails.
// Track axis is X; the rail yard extends deep into the background (negative Z).
const trackZ=[-54,-64,-74,-84];
for(const z of trackZ){
  const bed=box(250,.42,4.5,mats.ballast,0,-.08,z,false);bed.receiveShadow=true;
  for(let x=-124;x<=124;x+=2.55){box(2.35,.18,.25,mats.wood,x,.18,z,false);}
  for(const dz of [-.72,.72]){box(250,.24,.16,mats.rust,0,.36,z+dz,false);box(250,.07,.095,mats.rail,0,.51,z+dz,false);}
  // fastening plates at regular intervals, deliberately instanced to keep mobile draw calls low.
  const plateGeo=new THREE.BoxGeometry(.36,.055,.34),plateMat=new THREE.MeshStandardMaterial({color:0x343b3e,metalness:.72,roughness:.48});
  const plates=new THREE.InstancedMesh(plateGeo,plateMat,Math.floor(248/2.55)*2);let n=0;
  for(let x=-124;x<=124;x+=2.55)for(const dz of [-.72,.72]){const m=new THREE.Matrix4().makeTranslation(x,.33,z+dz);plates.setMatrixAt(n++,m);}scene.add(plates);
}
// Two island platforms with tactile warning strips, canopies, benches and information boards.
function platform(z){box(250,.92,5.7,mats.platform,0,.05,z,false);box(250,.1,.42,mats.yellow,0,.56,z+2.42,false);box(250,.08,.22,mats.dark,0,.57,z+2.75,false);
  for(let x=-112;x<=112;x+=16){box(.28,5,.28,mats.steel,x,3.05,z-.1);box(15,.22,5.4,mats.dark,x,5.65,z-.1);box(15,.1,5.4,mats.steel,x,5.78,z-.1);}
  for(let x=-100;x<=100;x+=34){bench(x,z-.6);}
}
platform(-59);platform(-79);
label('ПЛАТФОРМА № 1',-5,4.7,-55.4,11,1.8);label('ПЛАТФОРМА № 2',-5,4.7,-75.4,11,1.8);
// Catenary masts and overhead contact wires. Repeated gantries create a strong vanishing point.
for(let x=-112;x<=112;x+=18){
  for(const z of [-49,-89]){box(.24,13,.24,mats.steel,x,6.5,z);box(1.1,.32,.5,mats.dark,x,12.9,z);}
  line(new THREE.Vector3(x,12.4,-49),new THREE.Vector3(x,12.4,-89),.075,mats.steel);
  line(new THREE.Vector3(x-.8,11.8,-49),new THREE.Vector3(x+.8,11.8,-89),.035,mats.steel);
  for(const z of trackZ){line(new THREE.Vector3(x,11.4,z),new THREE.Vector3(x+9,10.5,z),.035,mats.steel);}
}
for(const z of trackZ){const wire=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,230,5),mats.steel);wire.rotation.z=Math.PI/2;wire.position.set(0,10.35,z);scene.add(wire);}
// Signal heads at the approach to the station. Emissive lenses remain readable at distance.
function signal(x,z){box(.28,7,.28,mats.dark,x,3.5,z);box(1.05,2.7,.52,mats.dark,x,6.9,z);for(let i=0;i<3;i++){const colors=[0xd52d32,0xf0b52c,0x3eaa67];const lens=new THREE.Mesh(new THREE.CircleGeometry(.27,18),new THREE.MeshStandardMaterial({color:colors[i],emissive:colors[i],emissiveIntensity:i===2?.75:.08}));lens.position.set(x,7.65-i*.75,z+.28);scene.add(lens);}}
signal(-18,-45);signal(28,-45);signal(75,-45);
// Far rail yard: service sheds, workshops, fencing, utility poles and distant city blocks.
function warehouse(x,z,w,d,h){box(w,h,d,mats.brick,x,h/2,z);box(w+1,.5,d+1,mats.dark,x,h+.15,z);for(let xx=x-w/2+3;xx<x+w/2-2;xx+=6){box(2.5,2.3,.12,mats.glass,xx,h*.55,z+d/2+.07);}for(let xx=x-w/2+4;xx<x+w/2;xx+=8)box(.18,h*.65,.2,mats.steel,xx,h*.52,z+d/2+.16);}
warehouse(-92,-130,34,22,10);warehouse(-38,-143,28,20,8);warehouse(42,-136,42,24,12);warehouse(101,-128,30,18,9);
// Maintenance yard sidings and buffer stops.
for(const z of [-112,-121,-130]){box(230,.32,3.3,mats.ballast,0,-.15,z,false);for(let x=-112;x<114;x+=2.7)box(2.3,.16,.22,mats.wood,x,.04,z,false);for(const dz of [-.7,.7])box(230,.18,.13,mats.rail,0,.22,z+dz,false);}
for(let x=-120;x<=120;x+=12){box(.22,3.6,.22,mats.steel,x,1.8,-98);box(1.2,.18,.18,mats.steel,x,3.55,-98);}
// Distant urban skyline silhouettes and tree belt close off the world instead of leaving a void.
const cityMat=[0x697780,0x77838a,0x606d76,0x858b8c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
const cityWindows=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,.9,.035),new THREE.MeshBasicMaterial({color:0x9aa9ad}),420);let wi=0;for(let i=0;i<27;i++){const x=-180+i*13.8+(Math.random()-.5)*4,z=-188-Math.random()*18,h=12+Math.random()*32,w=6+Math.random()*8;box(w,h,w*.8,cityMat[i%cityMat.length],x,h/2,z,false);for(let yy=4;yy<h-2;yy+=4)for(let xx=-w/2+1;xx<w/2-1;xx+=2){if(wi<420){const m=new THREE.Matrix4().makeTranslation(x+xx,yy,z+w*.4+.02);cityWindows.setMatrixAt(wi++,m);}}}cityWindows.count=wi;scene.add(cityWindows);
for(let x=-180;x<=180;x+=9){tree(x,-165,.7+Math.random()*.45);}
// Distant low hills beneath the cloudy horizon.
for(let i=0;i<15;i++){const hill=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:0x687a78,roughness:1}));hill.scale.set(18+Math.random()*18,8+Math.random()*12,12);hill.position.set(-180+i*26,-2,-205-Math.random()*5);scene.add(hill);}
// Platform information board and station wayfinding.
box(4.8,3.4,.42,mats.dark,34,4.2,-48);label('РАСПИСАНИЕ  ·  ПУТИ',34,4.4,-47.72,7.4,1.7);
box(2.1,5.4,.42,mats.dark,58,2.7,-10);label('РЖД',58,4.1,-9.72,1.8,.8);label('ВЫХОД  →',58,2.5,-9.72,2.1,.7);
// Fences and cable troughs along the railway boundary.
for(const side of [-1,1]){const x=side*18;for(let z=-48;z>=-151;z-=5){box(.12,1.55,.12,mats.steel,x,.78,z);box(.12,1.55,.12,mats.steel,x,.78,z-2.5);}box(.1,.12,108,mats.steel,x,1.42,-99);box(.1,.12,108,mats.steel,x,.75,-99);box(.8,.35,108,mats.dark,x+side*1.1,.12,-99);}

// Player, collisions and interaction.
const obstacles=[{x:0,z:-25,w:66,d:18}];
const player={x:0,z:16,y:1.72,vy:0};let yaw=0,pitch=0,active=false,running=false;
const toast=document.querySelector('#toast');
function notify(t){toast.textContent=t;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2100);}
function collides(x,z){return obstacles.some(o=>Math.abs(x-o.x)<o.w/2+1&&Math.abs(z-o.z)<o.d/2+1);}
function interact(){if(player.z<-43&&player.z>-100)notify('Железнодорожная зона: пути, контактная сеть и сигналы. Соблюдай безопасную дистанцию.');else if(player.z<-12&&player.z>-39&&Math.abs(player.x)<34)notify('Вокзал: главный вход, кассы и зал ожидания.');else if(player.x>20&&player.z<-8)notify('Информационное табло станции.');else notify('Привокзальная площадь.');}
document.querySelector('#enter').addEventListener('click',()=>{active=true;document.querySelector('#start').classList.add('hidden');notify('Добро пожаловать на станцию!');});
document.querySelector('#use').addEventListener('click',interact);
document.querySelector('#run').addEventListener('touchstart',e=>{e.preventDefault();running=true;},{passive:false});document.querySelector('#run').addEventListener('touchend',()=>running=false);
document.querySelector('#jump').addEventListener('pointerdown',()=>{if(player.y<=1.73)player.vy=7.1;});
const stick=document.querySelector('#stick'),knob=document.querySelector('#knob');let joy={x:0,y:0},joyId=null;
function joyMove(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=r.width*.32,len=Math.hypot(dx,dy);if(len>max){dx*=max/len;dy*=max/len;}joy.x=dx/max;joy.y=dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;}
stick.addEventListener('pointerdown',e=>{joyId=e.pointerId;stick.setPointerCapture(joyId);joyMove(e);});stick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
function joyEnd(){joyId=null;joy={x:0,y:0};knob.style.transform='translate(0,0)';}stick.addEventListener('pointerup',joyEnd);stick.addEventListener('pointercancel',joyEnd);
const look=document.querySelector('#lookzone');let lookId=null,lastX=0,lastY=0;
look.addEventListener('pointerdown',e=>{lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;look.setPointerCapture(lookId);});
look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId||!active)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=Math.max(-1.25,Math.min(1.25,pitch-dy*.0035));});
look.addEventListener('pointerup',()=>lookId=null);look.addEventListener('pointercancel',()=>lookId=null);
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='Space'&&player.y<=1.73)player.vy=7.1;});addEventListener('keyup',e=>{keys[e.code]=false;});
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);if(active){let sx=joy.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),sy=joy.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);const mag=Math.hypot(sx,sy);if(mag>1){sx/=mag;sy/=mag;}const sp=(running||keys.ShiftLeft?11:5.7)*dt;const dx=(sx*Math.cos(yaw)-sy*Math.sin(yaw))*sp,dz=(sx*Math.sin(yaw)+sy*Math.cos(yaw))*sp;const nx=THREE.MathUtils.clamp(player.x+dx,-126,126),nz=THREE.MathUtils.clamp(player.z+dz,-184,68);if(!collides(nx,player.z))player.x=nx;if(!collides(player.x,nz))player.z=nz;player.vy-=19*dt;player.y+=player.vy*dt;if(player.y<1.72){player.y=1.72;player.vy=0;}camera.position.set(player.x,player.y,player.z);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;document.querySelector('#where').textContent=player.z<-43?'ЖЕЛЕЗНОДОРОЖНЫЕ ПУТИ':player.z<-10?'ВОКЗАЛ':'ПРИВОКЗАЛЬНАЯ ПЛОЩАДЬ';}renderer.render(scene,camera);}
frame();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
