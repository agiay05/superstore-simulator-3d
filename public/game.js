import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $=s=>document.querySelector(s);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x172326);
scene.fog=new THREE.Fog(0x172326,34,72);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,100);
camera.position.set(0,1.7,9);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.25;
$("#game").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce9e7,0x353c39,1.15));
const sun=new THREE.DirectionalLight(0xfff0d8,2.1);
sun.position.set(-8,14,9); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-18; sun.shadow.camera.right=18;
sun.shadow.camera.top=18; sun.shadow.camera.bottom=-18; sun.shadow.bias=-0.00015; scene.add(sun);

const material=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const mats={
 floor:material(0x777d7a,.32),wall:material(0xd8d8d1,.82),wood:material(0x76513a,.42),
 dark:material(0x172323,.32,.25),metal:material(0x667474,.28,.78),glass:material(0x9bc4c5,.12,.35),
 green:material(0x397d50,.65),white:material(0xf1f0e9,.35),
 trim:material(0x293738,.3,.55),shelfEdge:material(0x9a6d4c,.38)
};
function packageMaterial(base,label){
 const c=document.createElement("canvas");c.width=128;c.height=192;
 const x=c.getContext("2d");x.fillStyle=base;x.fillRect(0,0,128,192);
 x.fillStyle="rgba(255,255,255,.16)";x.fillRect(8,0,10,192);
 x.fillStyle="rgba(0,0,0,.12)";x.fillRect(0,0,128,18);
 x.fillStyle="#fff";x.font="bold 17px Arial";x.textAlign="center";x.fillText(label,64,105);
 x.fillStyle="rgba(255,255,255,.75)";x.fillRect(28,124,72,4);
 x.fillStyle="rgba(0,0,0,.2)";x.fillRect(0,174,128,18);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshStandardMaterial({map:t,roughness:.48,metalness:.02});
}
const productLooks=[
 packageMaterial("#c84c36","FRESH"),packageMaterial("#d29a32","FOOD"),
 packageMaterial("#278c83","DAIRY"),packageMaterial("#4d78a9","JUICE"),
 packageMaterial("#6d984c","GREEN"),packageMaterial("#a64c63","SNACK")
];
function cube(parent,w,h,d,x,y,z,mat){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
const floor=cube(scene,28,.2,24,0,-.1,0,mats.floor);
cube(scene,28,.22,24,0,4.05,0,material(0xe1e3df,.72));
cube(scene,28,4,.25,0,1.9,-12,mats.wall);
cube(scene,.25,4,24,-14,1.9,0,mats.wall);
cube(scene,.25,4,24,14,1.9,0,mats.wall);
cube(scene,28,.18,.12,0,.08,-11.82,material(0x9ba99e));
for(let x=-10;x<=10;x+=5) cube(scene,.04,3.3,.04,x,2,-11.82,material(0xc8d1ca));
for(let x=-10;x<=10;x+=5){
 cube(scene,2.6,.055,.72,x,3.89,0,material(0x263536,.3,.3));
 cube(scene,2.38,.025,.5,x,3.84,0,material(0xfff2d8,.22));
 const lamp=new THREE.PointLight(0xffedce,32,12); lamp.position.set(x,3.55,0); scene.add(lamp);
}
for(let x=-4;x<=4;x+=2) cube(scene,1.85,2.8,.06,x,1.4,11.82,mats.glass);

const objects=[];
function addProduct(parent,x,y,z,color){
 const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
 const type=(Math.floor((x+4)*13)+Math.floor(y*7)+Math.floor(z*9))%3;
 const mat=productLooks[Math.abs(color)%productLooks.length];
 if(type===0){
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.32,20),mat);
  body.position.y=.17;body.castShadow=true;g.add(body);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.108,.108,.025,20),mats.metal);lid.position.y=.34;g.add(lid);
 }else{
  const body=new THREE.Mesh(new THREE.BoxGeometry(.23,.34,.19),mat);
  body.position.y=.18;body.castShadow=true;body.receiveShadow=true;g.add(body);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.035,12),material(0xe9e5d7,.25));
  cap.position.set(.04,.37,0);g.add(cap);
 }
 return g;
}
function makeShelf(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);
 cube(g,2.35,.16,.92,0,.13,0,mats.dark);
 for(const side of [-1,1]){
  cube(g,.055,2.05,.08,side*1.1,1.08,-.39,mats.metal);
  for(let h=.35;h<2.1;h+=.16) cube(g,.065,.025,.1,side*1.1,h,-.39,mats.trim);
 }
 for(let level=0;level<4;level++){
  const y=.42+level*.48;
  cube(g,2.28,.075,.82,0,y,0,mats.wood);
  cube(g,2.3,.035,.045,0,y+.045,.42,mats.shelfEdge);
  for(let i=0;i<5;i++) addProduct(g,-.86+i*.43,y+.22,-.08,(i+level)%5);
 }
 objects.push({kind:"shelf",mesh:g,cost:1200});scene.add(g);return g;
}
function make(kind,x,z){
 if(kind==="shelf") return makeShelf(x,z);
 const g=new THREE.Group(); g.position.set(x,0,z);
 if(kind==="fridge"){
  cube(g,1.55,2.1,.9,0,1.05,0,material(0x9eafb0,.3,.35));
  cube(g,1.35,1.78,.035,0,1.12,.47,material(0x6f9ca0,.22,.2));
  cube(g,.05,1.5,.05,.57,1.1,.51,mats.metal);
  cube(g,1.58,.08,.92,0,2.12,0,mats.dark);
  for(let i=0;i<4;i++) cube(g,1.25,.035,.7,0,.55+i*.38,0,mats.metal);
 } else if(kind==="checkout"){
  cube(g,2.1,.95,1.1,0,.48,0,material(0x354b4a));
  cube(g,1.3,.12,.9,-.15,1,0,material(0x1d2829));
  cube(g,.5,.08,.5,.65,1.12,-.1,material(0x1b2425));
  cube(g,.3,.25,.04,.65,1.25,-.35,material(0x8bc4a7));
 } else {
  cube(g,.5,.45,.5,0,.22,0,material(0x986346));
  cube(g,.08,.8,.08,0,.8,0,mats.green);
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7,leaf=cube(g,.18,.42,.09,Math.cos(a)*.22,1.05,Math.sin(a)*.22,material(i%2?0x4e985e:0x70ad6c));
   leaf.rotation.z=-Math.cos(a)*.6; leaf.rotation.x=Math.sin(a)*.5;
  }
 }
 scene.add(g); objects.push({kind,mesh:g,cost:kind==="fridge"?3500:kind==="checkout"?2800:450}); return g;
}
makeShelf(-4,-3.5); makeShelf(0,-3.5); makeShelf(4,-3.5);
make("fridge",-9,-7); make("fridge",9,-7); make("checkout",8,8);
make("plant",-11,8); make("plant",11,8);

let money=25000,buildMode=null,selected=null,yaw=0,pitch=0,locked=false;
let stock=36,orders=0,customers=0,toastTimer;
function toast(message){
 $("#toast").textContent=message; $("#toast").classList.add("show");
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("#toast").classList.remove("show"),2300);
}
function refresh(){
 $("#cash").textContent="₽ "+money.toLocaleString("ru-RU");
 $("#customers").textContent=String(customers);
}
function panel(show){$("#buildPanel").classList.toggle("hidden",!show);}
$("#menuToggle").onclick=()=>panel($("#buildPanel").classList.contains("hidden"));
$("#closePanel").onclick=()=>panel(false);
$("#playMode").onclick=()=>{buildMode=null;panel(false);toast("Магазин открыт. Подойдите к полкам или кассе.");};
document.querySelectorAll("[data-build]").forEach(button=>{
 button.addEventListener("click",()=>{
  buildMode=button.dataset.build; panel(false);
  toast("Предмет появится перед вами. Нажмите «ВЗАИМОДЕЙСТВИЕ» для установки.");
 });
});

const ray=new THREE.Raycaster(),center=new THREE.Vector2(0,0);
function groundPoint(){
 // Mobile placement must not depend on aiming the camera down at the floor.
 // Place the selected item a short distance in front of the player instead.
 const direction=new THREE.Vector3(); camera.getWorldDirection(direction);
 const p=camera.position.clone().add(direction.multiplyScalar(3.2));
 return new THREE.Vector3(THREE.MathUtils.clamp(p.x,-11,11),0,THREE.MathUtils.clamp(p.z,-9,9));
}
function placeObject(){
 const p=groundPoint(); if(!p){toast("Посмотрите на пол, чтобы разместить предмет");return;}
 const costs={shelf:1200,fridge:3500,checkout:2800,plant:450},cost=costs[buildMode];
 if(money<cost){toast("Недостаточно денег");return;}
 const x=THREE.MathUtils.clamp(p.x,-11,11),z=THREE.MathUtils.clamp(p.z,-9,9);
 money-=cost; selected=make(buildMode,x,z); refresh(); buildMode=null;
 toast("Предмет установлен. Его можно повернуть кнопкой ↻.");
}
function nearestObject(kind,maxDistance=3.2){
 let best=null,dist=maxDistance;
 for(const o of objects){if(kind&&o.kind!==kind)continue;const d=o.mesh.position.distanceTo(camera.position);if(d<dist){best=o;dist=d;}}
 return best;
}
function interact(){
 if(buildMode){placeObject();return;}
 const checkout=nearestObject("checkout",3.3);
 if(checkout){
  if(stock<=0){toast("На складе нет товара. Закажите поставку.");return;}
  stock--; money+=180; orders++; refresh();
  toast("Покупка оформлена: +₽ 180. Остаток товара: "+stock); return;
 }
 const shelf=nearestObject("shelf",3.2);
 if(shelf){
  if(stock>=99){toast("Склад заполнен");return;}
  stock=Math.min(99,stock+6); refresh(); toast("Вы пополнили полку. Запас: "+stock); return;
 }
 toast("Подойдите к стеллажу или кассе. Нажмите действие рядом с ними.");
}
$("#actionBtn").onclick=interact;
$("#rotateObject").onclick=()=>{
 if(selected){selected.rotation.y+=Math.PI/2;toast("Предмет повёрнут");}
 else toast("Сначала разместите предмет");
};
$("#orderBtn")?.addEventListener("click",()=>{
 if(money<1000){toast("Недостаточно денег для заказа");return;}
 money-=1000;stock=Math.min(99,stock+30);refresh();toast("Поставка принята: +30 товаров");
});
const isMobile=matchMedia("(pointer:coarse)").matches;
const keys={};
addEventListener("keydown",e=>{
 keys[e.code]=true;
 if(e.code==="KeyE"||e.code==="Enter")interact();
 if(e.code==="KeyR"&&selected)selected.rotation.y+=Math.PI/2;
 if(e.code==="Escape")panel(!$("#buildPanel").classList.contains("hidden"));
});
addEventListener("keyup",e=>keys[e.code]=false);
let joyX=0,joyY=0;
const joy=$("#joystick"),stick=$("#stick");
function moveJoy(e){
 const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=39;
 if(len>max){dx=dx/len*max;dy=dy/len*max;}
 joyX=dx/max;joyY=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;
}
joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);moveJoy(e);});
joy.addEventListener("pointermove",e=>{if(e.buttons)moveJoy(e);});
function stopJoy(){joyX=joyY=0;stick.style.transform="translate(0,0)";}
joy.addEventListener("pointerup",stopJoy);joy.addEventListener("pointercancel",stopJoy);

let lookId=null,lastLook=null;
renderer.domElement.addEventListener("pointerdown",e=>{
 if(isMobile){if(e.clientX>innerWidth*.38){lookId=e.pointerId;lastLook={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);}}
 else if(!buildMode)renderer.domElement.requestPointerLock?.();
});
renderer.domElement.addEventListener("pointermove",e=>{
 if(locked){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0022,-1.15,1.15);}
 else if(isMobile&&e.pointerId===lookId&&lastLook){
  yaw-=(e.clientX-lastLook.x)*.006;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastLook.y)*.006,-1.15,1.15);
  lastLook={x:e.clientX,y:e.clientY};
 }
});
renderer.domElement.addEventListener("pointerup",e=>{if(e.pointerId===lookId){lookId=null;lastLook=null;}});
document.addEventListener("pointerlockchange",()=>locked=document.pointerLockElement===renderer.domElement);
renderer.domElement.addEventListener("click",()=>{if(buildMode&&!isMobile)placeObject();});

const npcMaterials=[material(0x527b71),material(0x9b6b4d),material(0x526d9a),material(0x8a8b57)];
const npcs=[];
for(let i=0;i<5;i++){
 const g=new THREE.Group();cube(g,.42,.8,.28,0,.55,0,npcMaterials[i%4]);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.19,14,12),material(0xc99573));head.position.y=1.08;g.add(head);
 g.position.set(-8+i*3,0,-8+(i%2)*2);scene.add(g);
 npcs.push({mesh:g,phase:i*1.7,speed:.25+i*.04});
}
customers=npcs.length;refresh();

const socket=window.io?.();
const peers={},avatars={};
socket?.on("welcome",()=>toast("Подключено к серверу"));
socket?.on("player:update",p=>{
 peers[p.id]=p;
 if(!avatars[p.id]){
  const g=new THREE.Group();cube(g,.45,1.3,.35,0,.65,0,material(0x55a98b));scene.add(g);avatars[p.id]=g;
 }
 avatars[p.id].position.set(p.x,0,p.z);avatars[p.id].rotation.y=p.yaw;
});
socket?.on("player:left",id=>{delete peers[id];if(avatars[id]){scene.remove(avatars[id]);delete avatars[id];}});

const clock=new THREE.Clock();let lastSend=0;
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joyY;
 const side=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joyX;
 const speed=4.2*(keys.ShiftLeft?1.35:1);
 camera.position.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed*dt;
 camera.position.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed*dt;
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-12.5,12.5);
 camera.position.z=THREE.MathUtils.clamp(camera.position.z,-10.5,10.5);
 camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;
 npcs.forEach(n=>{
  n.phase+=dt*n.speed;
  n.mesh.position.x=THREE.MathUtils.clamp(n.mesh.position.x+Math.sin(n.phase)*dt*.6,-11,11);
  n.mesh.position.z=THREE.MathUtils.clamp(n.mesh.position.z+Math.cos(n.phase*.7)*dt*.45,-9,9);
  n.mesh.rotation.y=Math.atan2(Math.cos(n.phase),-Math.sin(n.phase));
 });
 if(socket&&now-lastSend>100){socket.emit("player:update",{x:camera.position.x,z:camera.position.z,yaw});lastSend=now;}
 $("#online").textContent=String(1+Object.keys(peers).length);
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
addEventListener("resize",resize);
try{if(isMobile&&screen.orientation?.lock)screen.orientation.lock("landscape").catch(()=>{});}catch{}
toast("Добро пожаловать! Откройте меню строительства или начните игру.");
