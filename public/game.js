import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $=s=>document.querySelector(s);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9caeaa);
scene.fog=new THREE.Fog(0x9caeaa,42,92);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,120);
camera.position.set(0,1.68,10);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.physicallyCorrectLights=true;
renderer.domElement.style.touchAction="none";
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$("#game").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f1ef,0x64645b,1.55));
const keyLight=new THREE.DirectionalLight(0xffefd9,2.1);
keyLight.position.set(-12,18,8);keyLight.castShadow=true;
keyLight.shadow.mapSize.set(2048,2048);
keyLight.shadow.normalBias=.035;
keyLight.shadow.camera.left=-22;keyLight.shadow.camera.right=22;
keyLight.shadow.camera.top=22;keyLight.shadow.camera.bottom=-22;
keyLight.shadow.bias=-.0002;scene.add(keyLight);
const fill=new THREE.AmbientLight(0xffffff,.32);scene.add(fill);
const warmBounce=new THREE.DirectionalLight(0xd8e8ff,.45);warmBounce.position.set(12,8,-10);scene.add(warmBounce);

const mat=(color,rough=.65,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const M={
 wall:mat(0xe1e0d9,.86),floor:mat(0xaaa9a1,.42),tile:mat(0xbab9b1,.38),
 ceiling:mat(0xf0f0eb,.8),metal:mat(0x566565,.28,.78),dark:mat(0x182b2a,.32,.25),
 wood:mat(0x76513a,.43),edge:mat(0xa87950,.4),glass:mat(0x9ac4c6,.15,.25),
 green:mat(0x1e604d,.48),white:mat(0xf7f4e9,.42),black:mat(0x202728,.4),
 red:mat(0xb94f3d,.45),yellow:mat(0xd5a53a,.48)
};
function box(parent,w,h,d,x,y,z,material,opts={}){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 mesh.position.set(x,y,z);mesh.castShadow=opts.cast!==false;mesh.receiveShadow=true;
 parent.add(mesh);return mesh;
}
function cylinder(parent,rt,rb,h,x,y,z,material,segments=18){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);
 mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
}
function canvasTexture(draw,w=256,h=256){
 const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const floorTex=canvasTexture((c,w,h)=>{
 c.fillStyle="#aaa9a2";c.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=64){
  c.fillStyle=((x+y)/64)%2?"#b5b4ac":"#a4a49d";c.fillRect(x+1,y+1,62,62);
  c.strokeStyle="#8e918c";c.lineWidth=2;c.strokeRect(x+1,y+1,62,62);
 }
},256,256);
floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;floorTex.repeat.set(7,6);
const floorMat=new THREE.MeshStandardMaterial({map:floorTex,roughness:.48});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(34,29),floorMat);
floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.receiveShadow=true;scene.add(floor);
box(scene,34,.24,29,0,-.25,0,mat(0x777d78));
box(scene,34,.22,29,0,4.2,0,M.ceiling);
box(scene,34,4.25,.25,0,1.95,-14.5,M.wall);
box(scene,.25,4.25,29,-17,1.95,0,M.wall);
box(scene,.25,4.25,29,17,1.95,0,M.wall);
box(scene,34,.16,.15,0,.1,-14.34,mat(0x9ba69f));
box(scene,34,.16,.15,0,.1,14.34,mat(0x9ba69f));

// Window bays and wall trim
for(let x=-13;x<=13;x+=4.3){
 box(scene,3.8,1.25,.08,x,2.65,-14.34,M.glass);
 box(scene,.055,1.3,.12,x-1.9,2.65,-14.27,M.metal);
 box(scene,.055,1.3,.12,x+1.9,2.65,-14.27,M.metal);
}
box(scene,34,.12,.18,0,.24,-14.25,M.dark);

// Ceiling light panels and practical pools of light
for(let x=-13;x<=13;x+=6.5)for(let z=-10;z<=10;z+=7){
 box(scene,3.1,.07,1.25,x,4.05,z,mat(0x3c4846,.3,.2));
 box(scene,2.85,.035,1.02,x,4.005,z,mat(0xfff3d7,.25));
 const p=new THREE.PointLight(0xffe9c9,28,12,1.7);p.position.set(x,3.7,z);scene.add(p);
}

// Retail signs
function sign(text,x,z,color="#173c35"){
 const tex=canvasTexture((c,w,h)=>{
  c.fillStyle="#18352f";c.fillRect(0,0,w,h);
  c.fillStyle="#eaf4e9";c.font="bold 34px Arial";c.textAlign="center";c.textBaseline="middle";c.fillText(text,w/2,h/2);
 },512,128);
 const m=new THREE.MeshBasicMaterial({map:tex});
 const s=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.8),m);s.position.set(x,3.25,z);scene.add(s);
 box(scene,3.25,.06,.12,x,3.68,z, M.dark);
}
sign("FRESH FOOD",-10,-10.7);sign("DRINKS",-3,-10.7);sign("DAIRY",4,-10.7);sign("SNACKS",11,-10.7);

// Product package library with designed labels
const palette=[
 ["#c84c38","FRESH"],["#d3a13a","FOOD"],["#258a7e","MILK"],
 ["#477da9","JUICE"],["#719a4c","GREEN"],["#a64d62","SNACK"],
 ["#e0e0d7","HOME"],["#805caa","COFFEE"]
];
const packageMats=palette.map(([color,label])=>{
 const t=canvasTexture((c,w,h)=>{
  c.fillStyle=color;c.fillRect(0,0,w,h);
  c.fillStyle="rgba(255,255,255,.2)";c.fillRect(12,0,13,h);
  c.fillStyle="rgba(0,0,0,.14)";c.fillRect(0,0,w,25);
  c.fillStyle="#fff";c.textAlign="center";c.font="bold 24px Arial";c.fillText(label,w/2,104);
  c.fillStyle="rgba(255,255,255,.8)";c.fillRect(38,125,w-76,5);
  c.fillStyle="rgba(0,0,0,.2)";c.fillRect(0,h-18,w,18);
 },128,160);
 return new THREE.MeshStandardMaterial({map:t,roughness:.52});
});
const productTypes=["Коробка","Бутылка","Банка","Пакет"];
function product(parent,x,y,z,index,scale=1){
 const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
 const type=index%4,m=packageMats[index%packageMats.length],label=palette[index%palette.length][1];
 if(type===1){
  const bottle=cylinder(g,.105,.12,.34,0,.18,0,m,24);
  cylinder(g,.047,.047,.045,0,.37,0,M.yellow,16);
  cylinder(g,.11,.11,.08,0,.2,0,M.white,24);
  box(g,.16,.012,.08,0,.2,-.105,M.white,{cast:false});
 }else if(type===2){
  cylinder(g,.115,.115,.29,0,.15,0,m,24);
  cylinder(g,.12,.12,.035,0,.31,0,M.metal,24);
  cylinder(g,.12,.12,.025,0,-.005,0,M.dark,24);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.118,.118,.1,24,1,true),M.white);band.position.y=.15;g.add(band);
 }else{
  const w=type===0?.23:.25,h=type===0?.34:.29,d=type===0?.19:.16;
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.y=h/2;b.castShadow=true;g.add(b);
  box(g,w*.82,.025,d*1.03,0,h+.012,0,M.white,{cast:false});
  box(g,.025,h*.72,.012,-w*.31,h/2,-d/2-.008,M.white,{cast:false});
  box(g,w*.62,.018,.012,0,h*.48,-d/2-.01,M.yellow,{cast:false});
 }
 return g;
}
// Gondola shelves: steel frame, wood-look shelves, stocked product rows
const objects=[];
function shelf(x,z,rotation=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 box(g,2.65,.17,1.05,0,.13,0,M.dark);
 for(const side of [-1,1]){
  box(g,.065,2.25,.08,side*1.25,1.17,-.43,M.metal);
  box(g,.065,2.25,.08,side*1.25,1.17,.43,M.metal);
  for(let k=0;k<8;k++)box(g,.08,.025,.12,side*1.25,.32+k*.26,-.43,M.edge);
 }
 for(let level=0;level<5;level++){
  const y=.42+level*.42;
  box(g,2.52,.07,.94,0,y,0,M.wood);
  box(g,2.54,.035,.055,0,y+.045,.48,M.edge);
  for(let i=0;i<8;i++){
   const p=product(g,-1.08+i*.31,y+.07,-.12,(i+level*3)%8,.82);
   p.userData={kind:"product",stock:true};
  }
 }
 objects.push({kind:"shelf",mesh:g,cost:1200});return g;
}
shelf(-10,-5);shelf(-5,-5);shelf(0,-5);shelf(5,-5);shelf(10,-5);
shelf(-10,2,Math.PI/2);shelf(10,2,Math.PI/2);

// Refrigerated wall cases with glass doors, shelves and goods
function fridge(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 box(g,2.7,2.45,.95,0,1.22,0,M.dark);
 box(g,2.5,2.22,.75,0,1.28,-.04,mat(0x8eaaa8,.32,.22));
 for(let k=0;k<4;k++){
  box(g,2.35,.045,.67,0,.48+k*.47,.05,M.metal);
  for(let i=0;i<7;i++)product(g,-1.02+i*.34,.55+k*.47,.13,(i+k+2)%8,.76);
 }
 for(let i=0;i<3;i++){
  box(g,.76,2.12,.045,-.82+i*.82,1.25,.47,M.glass);
  box(g,.035,1.65,.045,-.48+i*.82,1.28,.51,M.metal);
 }
 box(g,2.75,.12,1,0,2.47,0,M.dark);
 objects.push({kind:"fridge",mesh:g,cost:3500});return g;
}
fridge(-14,-8);fridge(14,-8);

// Checkout islands and conveyor details
function checkout(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 box(g,2.8,1.02,1.3,0,.52,0,mat(0x263b39,.35,.2));
 box(g,1.8,.12,1.15,-.35,1.1,0,mat(0x1a2424,.25,.3));
 box(g,.7,.08,.9,.95,1.1,-.05,M.metal);
 box(g,.42,.3,.08,.95,1.28,-.4,mat(0x162626,.22));
 box(g,.34,.21,.025,.95,1.29,-.445,mat(0x8ad3ad,.18));
 box(g,.12,.75,.12,-1.12,.85,0,M.metal);
 box(g,.75,.06,.5,-1.12,1.24,0,M.dark);
 const scanner=new THREE.PointLight(0x48ff9b,2,1.8);scanner.position.set(.9,1.35,-.3);g.add(scanner);
 objects.push({kind:"checkout",mesh:g,cost:2800});return g;
}
checkout(-12,10);checkout(-7,10);

// Decor, plants, wall posters
function plant(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 cylinder(g,.34,.42,.48,0,.24,0,mat(0x765342),24);
 cylinder(g,.3,.34,.08,0,.5,0,mat(0x3d2921),24);
 cylinder(g,.055,.07,.85,0,.92,0,mat(0x3c7950),12);
 for(let i=0;i<9;i++){
  const a=i*Math.PI*2/9;
  const leaf=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),mat(i%2?0x3e8752:0x5d9d60));
  leaf.scale.set(.55,1.65,.45);leaf.position.set(Math.cos(a)*.23,1.12+Math.sin(i*2)*.12,Math.sin(a)*.23);leaf.rotation.z=-Math.cos(a)*.7;g.add(leaf);
 }
 objects.push({kind:"plant",mesh:g,cost:450});
}
plant(-15,12);plant(15,12);

// Human shoppers with heads, hair, torsos, arms, legs and baskets
const peopleMats=[0x476d86,0x9a6a4e,0x557c5c,0x80618e,0xb17b42,0x5d6b79].map(c=>mat(c,.75));
const skin=mat(0xc58e6b,.8),hair=mat(0x382d27,.85),shoe=mat(0x222728,.7);
const shoppers=[];
function shopper(x,z,i){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const body=new THREE.Group();g.add(body);
 const shirt=peopleMats[i%peopleMats.length],pants=mat(i%2?0x303b48:0x45413c,.82),skinTone=[0xc58e6b,0x9e6d50,0xe0b28e,0xb87c5b][i%4],skinMat=mat(skinTone,.8),hairMat=mat([0x302721,0x514037,0x1e1b1a,0x72563b][i%4],.9);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.245,.52,6,12),shirt);torso.position.y=1.12;torso.castShadow=true;body.add(torso);
 const neck=cylinder(body,.075,.085,.14,0,1.48,0,skinMat,12);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.205,24,18),skinMat);head.scale.set(.9,1.12,.94);head.position.y=1.69;head.castShadow=true;body.add(head);
 const haircap=new THREE.Mesh(new THREE.SphereGeometry(.211,24,12,0,Math.PI*2,0,Math.PI*.62),hairMat);haircap.scale.set(.94,.9,.98);haircap.position.y=1.75;body.add(haircap);
 const eyeWhite=mat(0xf4eee4,.5),iris=mat(0x392b22,.35),shoeMat=mat(0x202426,.72),sole=mat(0xaaa79c,.8);
 for(const side of [-1,1]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),eyeWhite);eye.position.set(side*.075,1.7,-.178);body.add(eye);
  const pupil=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),iris);pupil.position.set(side*.075,1.7,-.2);body.add(pupil);
  const brow=box(body,.07,.018,.018,side*.075,1.75,-.18,hairMat,{cast:false});
  const ear=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),skinMat);ear.position.set(side*.195,1.67,0);body.add(ear);
 }
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),shirt);shoulder.position.set(side*.25,1.28,0);body.add(shoulder);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.072,.38,5,10),shirt);arm.position.set(side*.32,1.05,0);arm.rotation.z=side*.12;body.add(arm);arms.push(arm);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),skinMat);hand.position.set(side*.34,.79,-.015);body.add(hand);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.47,5,10),pants);leg.position.set(side*.12,.43,0);body.add(leg);legs.push(leg);
  const shoeGroup=new THREE.Group();shoeGroup.position.set(side*.12,.13,-.055);body.add(shoeGroup);
  const soleMesh=box(shoeGroup,.19,.055,.34,0,0,0,sole);
  const shoeMesh=box(shoeGroup,.17,.12,.3,0,.07,-.01,shoeMat);
  for(let k=0;k<3;k++)box(shoeGroup,.12,.008,.012,0,.11,.08-k*.045,mat(0xc9c9c0),{cast:false});
 }
 const basket=new THREE.Group();basket.position.set(.4,.65,-.08);g.add(basket);
 box(basket,.4,.24,.31,0,0,0,mat(0x536d66,.5,.38));
 for(let k=0;k<5;k++)box(basket,.018,.23,.32,-.16+k*.08,0,0,M.metal);
 for(let k=0;k<4;k++)box(basket,.4,.018,.018,0,-.08+k*.055,-.16,M.metal);
 const state={mesh:g,body,arms,legs,phase:i*1.4,target:new THREE.Vector3(x,0,z),mode:"browse",timer:2+i*.7,walk:0,products:0};
 shoppers.push(state);return state;
}
for(let i=0;i<7;i++)shopper(-13+i*4,7+(i%2)*2,i);

// Aisle floor markers and checkout queue guide
for(let x=-14;x<=14;x+=2.5){
 const line=box(scene,.025,.012,12,x,.015,8,mat(0x8e928b),{cast:false});
}
for(let i=0;i<4;i++){
 const marker=new THREE.Mesh(new THREE.CircleGeometry(.12,16),mat(0xe7d59b));marker.rotation.x=-Math.PI/2;marker.position.set(-10+i*.65,.025,8.5);scene.add(marker);
}

// Game state and HUD
let money=25000,stock=120,sales=0,buildMode=null,selected=null,yaw=0,pitch=0;
let roomCode="",myId="",roomJoined=false;const remote={};
let joyX=0,joyY=0,lastToast=0;
function toast(s){$("#toast").textContent=s;$("#toast").classList.add("show");clearTimeout(lastToast);lastToast=setTimeout(()=>$("#toast").classList.remove("show"),2200);}
function refresh(){
 $("#cash").textContent="₽ "+money.toLocaleString("ru-RU");
 $("#stock").textContent=stock+" шт.";
 $("#sales").textContent=String(sales);
 $("#customers").textContent=String(shoppers.length);
 $("#taskTitle").textContent=sales>=5?"Отличная смена! Магазин развивается":"Обслужите покупателей";
 $("#taskProgress").textContent="Продажи: "+sales+"/5 · Товар на складе: "+stock;
 const s=$("#cash");s.title="Выручка: "+sales*220+" ₽ · Остаток товара: "+stock;
}
function panel(v){$("#buildPanel").classList.toggle("hidden",!v);}
$("#menuToggle").onclick=()=>panel($("#buildPanel").classList.contains("hidden"));
$("#closePanel").onclick=()=>panel(false);
$("#playMode").onclick=()=>{buildMode=null;panel(false);toast("Магазин открыт. Обслуживайте покупателей и пополняйте полки.");};
document.querySelectorAll("[data-build]").forEach(b=>b.onclick=()=>{
 buildMode=b.dataset.build;panel(false);
 toast("Режим размещения: подойдите к месту и нажмите «ВЗАИМОДЕЙСТВИЕ».");
});
function addFurniture(kind,x,z){
 if(kind==="shelf")return shelf(x,z);
 if(kind==="fridge")return fridge(x,z);
 if(kind==="checkout")return checkout(x,z);
 return plant(x,z);
}
function nearest(kind,limit=3.1){
 let best=null,dist=limit;
 for(const o of objects){if(kind&&o.kind!==kind)continue;const d=o.mesh.position.distanceTo(camera.position);if(d<dist){best=o;dist=d;}}
 return best;
}
function place(){
 if(!roomJoined){toast("Сначала войдите в онлайн-комнату");return;}
 const dir=new THREE.Vector3();camera.getWorldDirection(dir);
 const p=camera.position.clone().add(dir.multiplyScalar(3.5));
 const x=THREE.MathUtils.clamp(p.x,-14,14),z=THREE.MathUtils.clamp(p.z,-12,12);
 const costs={shelf:1200,fridge:3500,checkout:2800,plant:450},cost=costs[buildMode]||0,kind=buildMode;
 socket.emit("world:action",{type:"buy",kind,cost,x,z,rotation:yaw},result=>{
  if(!result?.ok){toast(result?.error||"Не удалось разместить предмет");return;}
  money=result.state.cash;stock=result.state.stock;refresh();buildMode=null;toast("Предмет добавлен в общий магазин.");
 });
}
function interact(){
 if(buildMode){place();return;}
 const c=nearest("checkout",3.5);
 if(c){
  const waiting=shoppers.filter(n=>n.mode==="checkout"&&n.mesh.position.distanceTo(c.mesh.position)<3.4);
  if(!waiting.length){toast("Покупатель ещё не подошёл к кассе");return;}
  socket.emit("world:action",{type:"sale"},result=>{
   if(!result?.ok){toast(result?.error||"Продажа не прошла");return;}
   applyRoomState(result.state);
   const customer=waiting[0];customer.mode="leave";customer.target.set(-14+Math.random()*28,0,13);customer.timer=8;
   toast("Чек оплачен · +₽ 220 · покупатель обслужен");
  });return;
 }
 const s=nearest("shelf",3.5);
 if(s){socket.emit("world:action",{type:"restock"},result=>{if(!result?.ok){toast(result?.error||"Нет товара");return;}applyRoomState(result.state);toast("Полка пополнена · "+result.amount+" товаров");});return;}
 const fr=nearest("fridge",3.5);if(fr){toast("Холодильник: отдел охлаждённых продуктов.");return;}
 toast("Подойдите к кассе, стеллажу или холодильнику.");
}
$("#actionBtn").onclick=interact;
$("#rotateObject").onclick=()=>{if(selected){selected.rotation.y+=Math.PI/2;toast("Предмет повёрнут");}else toast("Сначала разместите мебель");};
const order=document.createElement("button");order.className="primary";order.textContent="ЗАКАЗАТЬ ПОСТАВКУ · ₽ 1 000";order.style.marginTop="8px";$("#buildPanel").appendChild(order);
order.onclick=()=>{socket.emit("world:action",{type:"delivery"},result=>{if(!result?.ok){toast(result?.error||"Заказ не оформлен");return;}applyRoomState(result.state);toast("Общая поставка принята: +45 товаров");});};

// Touch-first joystick and right-side swipe camera
const joy=$("#joystick"),stick=$("#stick");
function updateJoy(e){
 const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
 const len=Math.hypot(dx,dy),max=39,k=len>max?max/len:1;
 joyX=dx*k/max;joyY=dy*k/max;stick.style.transform=`translate(${dx*k}px,${dy*k}px)`;
}
joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);updateJoy(e);});
joy.addEventListener("pointermove",e=>{if(e.buttons)updateJoy(e);});
function releaseJoy(){joyX=joyY=0;stick.style.transform="translate(0,0)";}
joy.addEventListener("pointerup",releaseJoy);joy.addEventListener("pointercancel",releaseJoy);
let look=null;
renderer.domElement.addEventListener("pointerdown",e=>{
 if(e.clientX>innerWidth*.34){look={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);}
});
renderer.domElement.addEventListener("pointermove",e=>{
 if(look&&look.id===e.pointerId){
  yaw-=(e.clientX-look.x)*.0052;
  pitch=THREE.MathUtils.clamp(pitch-(e.clientY-look.y)*.0052,-1.05,1.05);
  look.x=e.clientX;look.y=e.clientY;
 }
});
renderer.domElement.addEventListener("pointerup",e=>{if(look?.id===e.pointerId)look=null;});
renderer.domElement.addEventListener("pointercancel",()=>look=null);

// Customer behaviour: walk to shelves, browse, then queue at a till and leave
const destinations=[[-10,-5],[-5,-5],[0,-5],[5,-5],[10,-5],[-10,2],[10,2]];
function chooseTarget(n){
 const d=destinations[Math.floor(Math.random()*destinations.length)];
 n.target.set(d[0]+(Math.random()-.5),0,d[1]+(Math.random()-.5));
 n.mode="browse";n.timer=3+Math.random()*5;
 n.mesh.visible=true;
}
shoppers.forEach(chooseTarget);
function updateShoppers(dt,t){
 for(const n of shoppers){
  n.timer-=dt;
  const dx=n.target.x-n.mesh.position.x,dz=n.target.z-n.mesh.position.z,dist=Math.hypot(dx,dz);
  if(dist>.16){
   const speed=n.mode==="checkout"?.8:.62;
   n.mesh.position.x+=dx/dist*speed*dt;n.mesh.position.z+=dz/dist*speed*dt;
   n.mesh.rotation.y=Math.atan2(dx,dz);n.walk+=dt*7;
   n.legs[0].rotation.x=Math.sin(n.walk)*.55;n.legs[1].rotation.x=-Math.sin(n.walk)*.55;
   n.arms[0].rotation.x=-Math.sin(n.walk)*.35;n.arms[1].rotation.x=Math.sin(n.walk)*.35;
  }else if(n.timer<=0){
   if(n.mode==="browse"){n.mode="checkout";n.target.set(-10+(Math.random()*1.5),0,10.8);n.timer=10;}
   else if(n.mode==="checkout"){n.mode="leave";n.target.set(-14+Math.random()*28,0,13);n.timer=7;}
   else {n.mesh.position.set(-13+Math.random()*26,0,8+Math.random()*3);n.mesh.visible=true;chooseTarget(n);}
  }
  n.body.rotation.z=Math.sin(t*2+n.phase)*.015;
 }
}
let sprinting=false;
const sprintButton=$("#sprintBtn");
if(sprintButton){sprintButton.addEventListener("pointerdown",e=>{e.preventDefault();sprinting=true;sprintButton.classList.add("active");});const stopSprint=()=>{sprinting=false;sprintButton.classList.remove("active");};sprintButton.addEventListener("pointerup",stopSprint);sprintButton.addEventListener("pointercancel",stopSprint);sprintButton.addEventListener("lostpointercapture",stopSprint);}
const keys={};
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE"||e.code==="Enter")interact();if(e.code==="KeyR"&&selected)selected.rotation.y+=Math.PI/2;});
addEventListener("keyup",e=>keys[e.code]=false);

// Online rooms, shared store state and visible co-op characters
const socket=window.io?.();
function applyRoomState(state){
 if(!state)return;money=state.cash;stock=state.stock;sales=state.sales;refresh();
 $("#roomLabel").textContent=state.code||roomCode;
 if(Array.isArray(state.items))state.items.forEach(item=>{
  if(objects.some(o=>o.netId===item.id))return;
  const mesh=addFurniture(item.kind,item.x,item.z);mesh.rotation.y=item.rotation||0;
  const o=objects[objects.length-1];o.netId=item.id;
 });
}
function makeAvatar(p){
 if(!p||p.id===myId)return;
 if(remote[p.id])return remote[p.id];
 const group=new THREE.Group(),body=new THREE.Group();group.add(body);
 const shirt=mat(0x39866c,.72),pants=mat(0x273b4b,.85),face=mat(0xc58e6b,.82),hair=mat(0x30251f,.9),shoeMat=mat(0x202426,.7);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.245,.52,6,12),shirt);torso.position.y=1.12;body.add(torso);
 const neck=cylinder(body,.075,.085,.14,0,1.48,0,face,12);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.205,24,18),face);head.scale.set(.9,1.12,.94);head.position.y=1.69;body.add(head);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.212,24,12,0,Math.PI*2,0,Math.PI*.62),hair);cap.position.y=1.75;body.add(cap);
 const limbs=[];
 for(const side of [-1,1]){
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.072,.4,5,10),shirt);arm.position.set(side*.31,1.05,0);body.add(arm);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.48,5,10),pants);leg.position.set(side*.12,.43,0);body.add(leg);limbs.push(leg);
  const foot=box(body,.18,.13,.32,side*.12,.13,-.05,shoeMat);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),mat(0xf4eee4));eye.position.set(side*.075,1.7,-.178);body.add(eye);
  const pupil=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),mat(0x30251f));pupil.position.set(side*.075,1.7,-.2);body.add(pupil);
 }
 const labelTex=canvasTexture((c,w,h)=>{c.fillStyle="#102522e8";c.fillRect(0,0,w,h);c.fillStyle="#e9fff2";c.font="bold 30px Arial";c.textAlign="center";c.fillText(String(p.name||"Игрок").slice(0,16),w/2,43);},256,64);
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTex,transparent:true,depthTest:false}));label.position.y=2.18;label.scale.set(1.5,.38,1);group.add(label);
 group.userData.limbs=limbs;scene.add(group);remote[p.id]=group;return group;
}
function renderPlayers(players){
 $("#online").textContent=(players.length||1)+"/4";
 $("#roomPlayers").innerHTML=players.map(p=>'<span class="room-player">'+String(p.name).replace(/[<>]/g,"")+'</span>').join("");
 players.forEach(p=>{const a=makeAvatar(p);if(a){a.position.set(p.x||0,0,p.z||0);a.rotation.y=p.yaw||0;}});
}
function enterRoom(result){
 if(!result?.ok){$("#lobbyError").textContent=result?.error||"Не удалось войти";return;}
 roomJoined=true;myId=result.id;roomCode=result.state.code;
 $("#lobby").classList.add("hidden");applyRoomState(result.state);renderPlayers(result.state.players||[]);
 (result.state.players||[]).forEach(makeAvatar);
 toast("Вы в магазине "+roomCode+". Игроков: "+(result.state.players||[]).length+"/4");
}
function playerName(){return $("#playerName").value.trim()||"Игрок";}
$("#createRoom").onclick=()=>{if(!socket)return $("#lobbyError").textContent="Сервер пока недоступен";$("#lobbyError").textContent="Создаём магазин...";socket.emit("room:create",{name:playerName()},enterRoom);};
$("#joinRoom").onclick=()=>{if(!socket)return $("#lobbyError").textContent="Сервер пока недоступен";socket.emit("room:join",{name:playerName(),code:$("#roomCode").value},enterRoom);};
socket?.on("player:update",p=>{const a=makeAvatar(p);if(a){a.position.set(p.x||0,0,p.z||0);a.rotation.y=p.yaw||0;}});
socket?.on("player:joined",p=>{makeAvatar(p);toast((p.name||"Игрок")+" присоединился");});
socket?.on("player:left",id=>{if(remote[id])scene.remove(remote[id]);delete remote[id];});
socket?.on("room:players",renderPlayers);
socket?.on("world:event",event=>{
 if(event.type==="furniture"&&event.item){
  const item=event.item;
  if(!objects.some(o=>o.netId===item.id)){const mesh=addFurniture(item.kind,item.x,item.z);mesh.rotation.y=item.rotation||0;objects[objects.length-1].netId=item.id;}
 }
 if(event.state)applyRoomState(event.state);
 if(event.type==="restock")applyRoomState(event.state);
});
socket?.on("connect",()=>{$("#lobbyError").textContent="Сервер онлайн. Создайте комнату или введите код друга.";});
socket?.on("connect_error",()=>{$("#lobbyError").textContent="Нет связи с сервером. Обновите страницу через минуту.";});

const clock=new THREE.Clock();let sendAt=0;
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 const forward=-joyY+(keys.KeyW?1:0)-(keys.KeyS?1:0),side=joyX+(keys.KeyD?1:0)-(keys.KeyA?1:0);
 const speed=(keys.ShiftLeft||keys.ShiftRight||sprinting)?6.2:4.1;
 camera.position.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed*dt;
 camera.position.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed*dt;
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-15.5,15.5);
 camera.position.z=THREE.MathUtils.clamp(camera.position.z,-13.1,13.1);
 camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;
 updateShoppers(dt,t);
 if(socket&&roomJoined&&now-sendAt>100){socket.emit("player:update",{x:camera.position.x,z:camera.position.z,yaw});sendAt=now;}
 if(roomJoined)$("#online").textContent=String(1+Object.keys(remote).length)+"/4";
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
addEventListener("resize",resize);
try{if(screen.orientation?.lock)screen.orientation.lock("landscape").catch(()=>{});}catch{}
refresh();panel(false);toast("Добро пожаловать! Ваш супермаркет готов к работе.");
