import * as THREE from 'three';
import { STARTING_CASH } from '@marketverse/shared';
import { connectStore, type StoreRoom } from './network';

type ProductView = { id: string; name: string; price: number; amount: number };
type CustomerView = { id: string; x: number; z: number; phase?: string; productId?: string };

const root = document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML = `
<div class="hud">
  <header><div class="brand"><i>◆</i> MARKETVERSE <small>SINGLE PLAYER</small></div>
    <div class="stats"><span>ДЕНЬ <b id="day">01</b></span><span>БАЛАНС <b id="cash">$40</b></span><span>ТОВАРЫ <b id="stock">0</b></span><span>ПОКУПАТЕЛИ <b id="customers">0</b></span></div>
  </header>
  <div class="objective"><b><i></i> МАГАЗИН ОТКРЫТ</b><small id="hint">Подойди к кассе или зоне поставки</small></div>
  <aside class="inventory"><div class="panel-title">СКЛАД / ПОЛКИ <span>LIVE</span></div><div class="store-stats"><span>ПРОДАЖИ<b id="sales">0</b></span><span>ВЫРУЧКА<b id="revenue">$0</b></span><span>РЕЙТИНГ<b id="rating">5.0 ★</b></span></div><small class="service-line" id="service">0 обслужено · 0 ушли</small><div id="inventory-list">Ожидание данных…</div><button class="upgrade-button" id="upgrade">УЛУЧШИТЬ МАГАЗИН · $60</button><small class="upgrade-level" id="upgrade-level">УРОВЕНЬ 1 · ВМЕСТИМОСТЬ 24</small></aside>
  <div class="cross">＋</div>
  <div class="bottom"><button id="action">E　ВЗАИМОДЕЙСТВИЕ</button><div class="help">WASD — движение　 SHIFT — бег　 E — действие</div></div>
  <div class="toast" id="toast"></div>
  <div class="mobile-controls" id="mobile-controls">
    <div class="move-stick" id="move-stick" aria-label="Джойстик движения">
      <div class="stick-ring"><div class="stick-knob" id="stick-knob"></div></div>
      <span>ДВИЖЕНИЕ</span>
    </div>
    <div class="mobile-right">
      <div class="look-hint">ПОВОРОТ КАМЕРЫ — СВАЙП</div>
      <button class="mobile-run" id="mobile-run" aria-label="Бег">БЕГ</button>
      <button class="mobile-action" id="mobile-action" aria-label="Действие">E</button>
    </div>
  </div>
  <div class="start" id="start"><section><div class="eyebrow">BUILD • MANAGE • GROW TOGETHER</div><div class="start-brand">◆ MARKETVERSE 3D</div><h1>ТВОЙ МАГАЗИН.<br><em>ТВОЯ ИСТОРИЯ.</em></h1><p>Развивай собственный супермаркет. Пополняй полки, обслуживай покупателей и зарабатывай.</p><button id="play">НАЧАТЬ ИГРУ　→</button><small class="start-note">Одиночный режим · игра без подключения к серверу</small></section></div>
  <div class="portrait"><div>↻</div><b>Поверни устройство горизонтально</b><small>MARKETVERSE 3D лучше работает в альбомной ориентации</small></div>
</div>`;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c5c6');
scene.fog = new THREE.Fog('#a9c5c6', 24, 58);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 1.7, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x354039, 2.15));
const sun = new THREE.DirectionalLight(0xffedcf, 2.6);
sun.position.set(-5, 11, 5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); scene.add(sun);
const ceilingLight = new THREE.PointLight(0xffe2b0, 55, 18); ceilingLight.position.set(0, 4.5, 0); scene.add(ceilingLight);
for (const x of [-5, 0, 5]) {
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, .08, .42), new THREE.MeshStandardMaterial({ color: '#fff3d4', emissive: '#fff0c8', emissiveIntensity: 1.5 }));
  lamp.position.set(x, 4.82, -2); scene.add(lamp);
}
const mat = (color: string, roughness = .72, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
function block(w: number, h: number, d: number, color: string, x: number, y: number, z: number, metalness = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, .72, metalness));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
block(18, .2, 18, '#b8ad98', 0, -.12, 0);
block(18, 5, .25, '#d7ded6', 0, 2.4, -9);
block(.25, 5, 18, '#d7ded6', -9, 2.4, 0);
block(.25, 5, 18, '#d7ded6', 9, 2.4, 0);
block(18, .18, 18, '#f2eee4', 0, 5, 0);
for (let i = -1; i <= 1; i++) {
  block(3.2, 2.5, .12, '#24413b', i * 5, 2.2, -8.84);
  block(3.05, 2.32, .08, '#a9c5c6', i * 5, 2.2, -8.75);
}
const floorStripe = block(17.5, .012, .12, '#dfc995', 0, -.01, 0);
floorStripe.position.z = 1.15;
for (const x of [-3.2, 3.2]) {
  block(3.45, .16, 1.15, '#293d37', x, .32, -1.7);
  for (let level = 0; level < 3; level++) {
    block(3.45, .12, 1.08, '#354f45', x, .78 + level * .9, -1.7);
    block(3.48, .06, .08, '#d0a76b', x, .86 + level * .9, -1.14);
    block(.08, 2.9, .12, '#253b34', x - 1.62, 1.6, -1.12);
    block(.08, 2.9, .12, '#253b34', x + 1.62, 1.6, -1.12);
  }
  block(3.3, .32, .08, '#d8b779', x, 3.55, -1.1);
}
function label(text: string, x: number, y: number, z: number, color = '#fff5d8') {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#203b32'; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = color; ctx.font = 'bold 42px Arial'; ctx.textAlign = 'center'; ctx.fillText(text, 256, 82);
  const texture = new THREE.CanvasTexture(canvas); const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .7), new THREE.MeshBasicMaterial({ map: texture }));
  mesh.position.set(x, y, z); scene.add(mesh);
}
label('FRESH • ОВОЩИ', -3.2, 3.57, -1.02);
label('MARKET • ПРОДУКТЫ', 3.2, 3.57, -1.02);

// Дополнительное оформление торгового зала: плитка, торцы стеллажей, указатели и декор.
for (let i = -7; i <= 7; i += 2) {
  const seam = block(.018, .008, 17.4, '#a99f8d', i, -.012, 0);
  seam.castShadow = false;
}
for (let z = -7; z <= 7; z += 2) {
  const seam = block(17.4, .008, .018, '#a99f8d', 0, -.012, z);
  seam.castShadow = false;
}
for (const x of [-5.05, 0, 5.05]) {
  block(.035, 4.65, .035, '#b9a16f', x, 2.45, -8.68, .35);
}
block(17.4, .035, .12, '#d6b77e', 0, 4.82, -8.72, .25);
for (const x of [-3.2, 3.2]) {
  block(3.55, .08, .14, '#e3bd78', x, 3.72, -1.02, .25);
  block(.08, .2, .14, '#d8b779', x - 1.68, 3.65, -1.02);
  block(.08, .2, .14, '#d8b779', x + 1.68, 3.65, -1.02);
}
// Небольшие витрины с фруктами у торцов основных стеллажей.
for (const x of [-6.15, 6.15]) {
  block(1.35, .72, 1.05, '#6d4932', x, .36, 1.0);
  block(1.28, .08, .98, '#d5a45f', x, .76, 1.0);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 12), mat(['#d84f3d','#e7b83f','#82a84e'][(i+j)%3], .48));
      fruit.position.set(x - .42 + i * .42, .94 + (j%2)*.025, .78 + j * .36);
      fruit.castShadow = true; scene.add(fruit);
    }
  }
}
// Корзины и тележки у входа.
for (const x of [-2.4, 2.4]) {
  const basket = block(.58, .34, .42, '#b77b42', x, .18, 6.7);
  block(.62, .045, .46, '#e0b56d', x, .37, 6.7);
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 6, 16, Math.PI), mat('#303f3b', .45, .55));
    handle.rotation.z = Math.PI; handle.position.set(x + side*.12, .42, 6.7); scene.add(handle);
  }
}
// Растения смягчают углы помещения.
for (const x of [-8, 8]) {
  block(.72, .48, .72, '#72543b', x, .24, 7.6);
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(.18, .95, 7), mat(i%2 ? '#4f8a5d' : '#6da36d'));
    leaf.position.set(x + Math.cos(i*Math.PI/2)*.2, .9, 7.6 + Math.sin(i*Math.PI/2)*.2);
    leaf.rotation.z = (i%2 ? 1 : -1)*.18; scene.add(leaf);
  }
}

const productColors: Record<string, string> = { 'vegetables-01': '#8d9e50', 'vegetables-02': '#db8a36', 'fruits-01': '#c84d38', 'fruits-02': '#e5bd45', 'dairy-01': '#e5e3d6', 'dairy-02': '#e5b34f', 'bakery-01': '#b9783f', 'bakery-02': '#c99055', 'drinks-01': '#5e9fbd', 'drinks-02': '#8eaf55', 'snacks-01': '#d5a23f', 'snacks-02': '#ad7951' };
const productGroups = new Map<string, THREE.Group>();
function createProduct(id: string) {
  const group = new THREE.Group(); const color = productColors[id] ?? '#b9a36c';
  const geometry = id.startsWith('fruits') || id.startsWith('vegetables') ? new THREE.SphereGeometry(.17, 16, 12) : id.startsWith('drinks') || id.startsWith('dairy') ? new THREE.CylinderGeometry(.11, .13, .34, 14) : new THREE.BoxGeometry(.27, .3, .24);
  const box = new THREE.Mesh(geometry, mat(color, .5));
  box.position.y = .15; box.castShadow = true; group.add(box);
  if (!id.startsWith('fruits') && !id.startsWith('vegetables')) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(.275, .07, .245), mat('#f3e7c9'));
    stripe.position.y = .15; group.add(stripe);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .045, 12), mat(id === 'dairy-01' ? '#4b85c5' : '#e5d7b8'));
  cap.position.y = .17; group.add(cap);
  return group;
}
function updateShelfProducts(inventory: ProductView[]) {
  for (const group of productGroups.values()) scene.remove(group);
  productGroups.clear();
  inventory.forEach((product, index) => {
    const rackX = index < 6 ? -3.2 : 3.2;
    const slot = index % 6;
    const shelfLevel = Math.floor(slot / 2);
    const lane = slot % 2;
    const amount = Math.min(product.amount, 6);
    for (let i = 0; i < amount; i++) {
      const group = createProduct(product.id);
      group.position.set(rackX - 1.22 + lane * 1.32 + (i % 3) * .36, .98 + shelfLevel * .9, -1.9 + Math.floor(i / 3) * .34);
      scene.add(group); productGroups.set(product.id + '-' + i, group);
    }
  });
}
const delivery = block(.9, .68, .75, '#b9854d', -5, .36, 3.8);
block(.92, .08, .78, '#e8c78c', -5, .74, 3.8);
block(.28, .04, .8, '#5e4732', -5, .79, 3.8);
label('ПОСТАВКА', -5, 1.55, 3.8, '#f8d68e');
const till = block(2.5, 1.08, 1.25, '#354d45', 0, .54, 5);
block(2.3, .08, 1.18, '#b38b58', 0, 1.1, 5);
block(.5, .32, .42, '#172b28', -.7, 1.3, 4.78);
block(.4, .04, .3, '#4fa3a0', -.7, 1.48, 4.78);
block(.7, .07, .12, '#c5c9c0', .65, 1.18, 4.55, .4);
label('КАССА  •  CHECKOUT', 0, 2.0, 4.25);
for (let i = 0; i < 3; i++) {
  const fridge = block(1.45, 2.9, .7, '#45666a', -7.9 + i * 1.55, 1.45, -5.7, .3);
  block(1.3, 2.72, .06, '#a5c7c3', -7.9 + i * 1.55, 1.45, -5.32, .2);
  block(.06, 2.5, .08, '#d6e2d9', -7.35 + i * 1.55, 1.45, -5.25, .6);
}
const wallSign = label('MARKETVERSE', 0, 4.05, -8.65, '#f4d18e');
const remotePlayers = new Map<string, THREE.Group>();
const customers = new Map<string, THREE.Group>();
const peopleMaterials = ['#668f70', '#6686a1', '#bd795e', '#8875ad', '#b48b55'];
function makePerson(color: string, hairColor = '#302a27') {
  const group = new THREE.Group();
  const skin = mat('#d7a47f', .78);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.25, .56, 5, 10), mat(color));
  torso.position.y = .86; torso.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.105, .035, 6, 12), mat('#e6d9bd'));
  collar.position.set(0, 1.22, .02); collar.rotation.x = Math.PI / 2;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, .13, 10), skin);
  neck.position.y = 1.25;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), skin);
  head.position.y = 1.48; head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.228, 18, 12), mat(hairColor));
  hair.position.set(0, 1.59, -.025);
  const eyes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 8), mat('#f4eee4'));
    eye.position.set(side * .078, 1.49, .19); group.add(eye); eyes.push(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 8), mat('#26302e'));
    pupil.position.set(side * .078, 1.49, .211); group.add(pupil);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 8), skin);
  nose.position.set(0, 1.445, .205);
  const legs: THREE.Mesh[] = [];
  const arms: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.095, .48, 4, 8), mat('#293744'));
    leg.position.set(side * .12, .32, 0); group.add(leg); legs.push(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(.22, .12, .34), mat('#171f24', .82));
    shoe.position.set(0, -.28, .075); shoe.castShadow = true; leg.add(shoe);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .46, 4, 8), mat(color));
    arm.position.set(side * .31, .88, 0); arm.rotation.z = side * -.12; group.add(arm); arms.push(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.085, 10, 8), skin);
    hand.position.set(0, -.27, .015); arm.add(hand);
  }
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(.1, .12, .025), mat('#ffffff', .9));
  pocket.position.set(.13, .94, .235);
  group.add(torso, collar, neck, head, hair, nose, pocket);
  group.userData.legs = legs;
  group.userData.arms = arms;
  scene.add(group);
  return group;
}
function applyRemotePlayer(data: { sessionId: string; x: number; z: number; skin?: string }) {
  if (data.sessionId === room?.sessionId) return;
  const colors: Record<string, string> = { moss: '#668f70', ocean: '#6686a1', sunset: '#bd795e', violet: '#8875ad' };
  let avatar = remotePlayers.get(data.sessionId);
  if (!avatar) { avatar = makePerson(colors[data.skin ?? 'moss'] ?? colors.moss); remotePlayers.set(data.sessionId, avatar); }
  avatar.userData.targetPosition = new THREE.Vector3(data.x, 0, data.z);
}
function applyCustomer(data: CustomerView) {
  let shopper = customers.get(data.id);
  if (!shopper) { const index = [...data.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % peopleMaterials.length; shopper = makePerson(peopleMaterials[index]); customers.set(data.id, shopper); }
  shopper.userData.targetPosition = new THREE.Vector3(data.x, 0, data.z);
  shopper.rotation.y = data.phase === 'queue' ? Math.PI : Math.atan2(3.4 - data.x, -1.7 - data.z);
  const oldItem = shopper.getObjectByName('shopping-item');
  if (oldItem) shopper.remove(oldItem);
  if (data.productId) {
    const item = new THREE.Mesh(new THREE.BoxGeometry(.2, .24, .18), mat(productColors[data.productId] ?? '#d6b66f'));
    item.name = 'shopping-item'; item.position.set(.32, .94, .08); item.castShadow = true; shopper.add(item);
  }
}
let cash = STARTING_CASH, stock = 0, active = false, yaw = 0, pitch = 0;
let room: StoreRoom | null = null;
const keys = new Set<string>();
const toast = document.querySelector<HTMLElement>('#toast')!;
let toastTimer = 0;
function notify(message: string) { toast.textContent = message; toast.classList.add('show'); window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200); }
function updateStore(state: { cash: number; stock: number; customers: number; waiting: number; inventory?: ProductView[]; level?: number; maxStock?: number; upgradeCost?: number; sales?: number; revenue?: number; rating?: number; served?: number; lost?: number }) {
  cash = state.cash; stock = state.stock;
  document.querySelector('#cash')!.textContent = '$' + cash.toFixed(2);
  document.querySelector('#stock')!.textContent = String(stock);
  document.querySelector('#customers')!.textContent = String(state.customers);
  document.querySelector('#sales')!.textContent = String(state.sales ?? 0);
  document.querySelector('#revenue')!.textContent = String.fromCharCode(36) + Number(state.revenue ?? 0).toFixed(2);
  document.querySelector('#rating')!.textContent = Number(state.rating ?? 5).toFixed(1) + ' ★';
  document.querySelector('#service')!.textContent = (state.served ?? 0) + ' обслужено · ' + (state.lost ?? 0) + ' ушли';
  if (state.inventory) {
    document.querySelector('#inventory-list')!.innerHTML = state.inventory.map(p => `<div class="inventory-row"><span>${p.name}</span><b>${p.amount}</b></div>`).join('');
    updateShelfProducts(state.inventory);
  }
  const upgrade = document.querySelector<HTMLButtonElement>('#upgrade')!;
  const cost = state.upgradeCost ?? 60;
  upgrade.textContent = 'УЛУЧШИТЬ МАГАЗИН · $' + cost;
  upgrade.disabled = cash < cost;
  document.querySelector('#upgrade-level')!.textContent = 'УРОВЕНЬ ' + (state.level ?? 1) + ' · ВМЕСТИМОСТЬ ' + (state.maxStock ?? 24);
  document.querySelector('#hint')!.textContent = state.waiting > 0 ? 'Есть очередь — подойди к кассе и нажми E' : stock > 0 ? 'Покупатели выбирают товары на полках' : 'Запасы закончились — закажи поставку';
}
function act() {
  if (!room) { notify('Нет подключения к комнате.'); return; }
  if (camera.position.distanceTo(delivery.position) < 3.2) room.send('restock');
  else if (camera.position.distanceTo(till.position) < 3.5) room.send('checkout');
  else notify('Подойди к коробке поставки или к кассе.');
}
document.querySelector<HTMLButtonElement>('#play')!.addEventListener('click', async () => {
  const button = document.querySelector<HTMLButtonElement>('#play')!;
  if (active) return;
  button.disabled = true;
  button.textContent = 'ЗАПУСК ИГРЫ...';
  try {
    room = await connectStore('LOCAL', 'Игрок');
    room.onMessage('store-update', updateStore);
    room.onMessage('notice', (data: { message: string }) => notify(data.message));
    room.onMessage('players', (list: Array<{ sessionId: string; x: number; z: number; skin: string }>) => list.forEach(applyRemotePlayer));
    room.onMessage('player-state', applyRemotePlayer);
    room.onMessage('player-left', (data: { sessionId: string }) => { const avatar = remotePlayers.get(data.sessionId); if (avatar) { scene.remove(avatar); remotePlayers.delete(data.sessionId); } });
    room.onMessage('customers', (list: CustomerView[]) => list.forEach(applyCustomer));
    room.onMessage('customer-state', applyCustomer);
    room.onMessage('customer-left', (data: { id: string }) => { const shopper = customers.get(data.id); if (shopper) { scene.remove(shopper); customers.delete(data.id); } });
    room.send('sync');
    active = true;
    document.querySelector('#start')!.classList.add('hide');
    notify('Одиночная игра запущена');
    if (matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock();
  } catch (error) {
    console.error('Не удалось запустить локальную игру:', error);
    notify('Не удалось запустить игру. Обнови страницу и попробуй снова.');
    button.disabled = false;
    button.textContent = 'НАЧАТЬ ИГРУ　→';
  }
});
document.querySelector('#action')!.addEventListener('click', act);
document.querySelector('#upgrade')!.addEventListener('click', () => { if (room) room.send('upgrade'); else notify('Сначала войди в магазин.'); });
document.querySelector('#mobile-action')!.addEventListener('click', act);
addEventListener('keydown', e => {
  if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  if (!active) return;
  keys.add(({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'} as Record<string,string>)[e.code] ?? e.code);
  if (e.code === 'KeyE') act();
}, { passive: false });
addEventListener('keyup', e => {
  keys.delete(e.code);
  const mapped = ({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'} as Record<string,string>)[e.code];
  if (mapped) keys.delete(mapped);
});
renderer.domElement.addEventListener('click', () => { if (active && matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === renderer.domElement) { yaw -= e.movementX * .002; pitch = THREE.MathUtils.clamp(pitch - e.movementY * .002, -1.1, 1.1); } });
const stick = document.querySelector<HTMLElement>('#move-stick')!;
const knob = document.querySelector<HTMLElement>('#stick-knob')!;
const stickKeys = new Set<string>();
let stickPointer: number | null = null;
function clearStick() {
  stickPointer = null;
  stickKeys.clear();
  knob.style.transform = 'translate(0px, 0px)';
}
stick.addEventListener('pointerdown', event => {
  if (!active || stickPointer !== null) return;
  event.preventDefault();
  stickPointer = event.pointerId;
  stick.setPointerCapture(event.pointerId);
  updateStick(event);
});
function updateStick(event: PointerEvent) {
  if (stickPointer !== event.pointerId) return;
  const rect = stick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const dx = event.clientX - cx, dy = event.clientY - cy;
  const max = rect.width * .31;
  const length = Math.hypot(dx, dy);
  const scale = length > max ? max / length : 1;
  const x = dx * scale, y = dy * scale;
  knob.style.transform = `translate(${x}px, ${y}px)`;
  stickKeys.clear();
  const nx = x / max, ny = y / max;
  if (ny < -.22) stickKeys.add('KeyW');
  if (ny > .22) stickKeys.add('KeyS');
  if (nx < -.22) stickKeys.add('KeyA');
  if (nx > .22) stickKeys.add('KeyD');
}
stick.addEventListener('pointermove', updateStick);
const releaseStick = (event: PointerEvent) => { if (stickPointer === event.pointerId) clearStick(); };
stick.addEventListener('pointerup', releaseStick);
stick.addEventListener('pointercancel', releaseStick);
stick.addEventListener('lostpointercapture', clearStick);
const runButton = document.querySelector<HTMLButtonElement>('#mobile-run')!;
runButton.addEventListener('pointerdown', event => { event.preventDefault(); if (active) keys.add('ShiftLeft'); });
const stopRun = () => keys.delete('ShiftLeft');
runButton.addEventListener('pointerup', stopRun);
runButton.addEventListener('pointercancel', stopRun);
runButton.addEventListener('lostpointercapture', stopRun);
runButton.addEventListener('contextmenu', event => event.preventDefault());
addEventListener('blur', () => {
  keys.clear();
  clearStick();
  lookTouch = null;
});
let lookTouch: { x: number; y: number } | null = null;
let lookTouchId: number | null = null;
renderer.domElement.addEventListener('touchstart', e => {
  if (!active) return;
  for (const t of Array.from(e.changedTouches)) {
    if (t.clientX > innerWidth * .42 && lookTouchId === null) {
      lookTouchId = t.identifier;
      lookTouch = { x: t.clientX, y: t.clientY };
    }
  }
}, { passive: true });
renderer.domElement.addEventListener('touchmove', e => {
  if (lookTouchId === null || !lookTouch) return;
  const t = Array.from(e.changedTouches).find(touch => touch.identifier === lookTouchId);
  if (!t) return;
  const dx = t.clientX - lookTouch.x, dy = t.clientY - lookTouch.y;
  yaw -= dx * .006; pitch = THREE.MathUtils.clamp(pitch - dy * .006, -1.1, 1.1);
  lookTouch = { x: t.clientX, y: t.clientY };
}, { passive: true });
const endLookTouch = (e: TouchEvent) => {
  if (lookTouchId !== null && Array.from(e.changedTouches).some(t => t.identifier === lookTouchId)) {
    lookTouchId = null; lookTouch = null;
  }
};
renderer.domElement.addEventListener('touchend', endLookTouch);
renderer.domElement.addEventListener('touchcancel', endLookTouch);
let lastNetworkUpdate = 0, lastSentX = camera.position.x, lastSentZ = camera.position.z;
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), .04);
  for (const actor of [...remotePlayers.values(), ...customers.values()]) {
    const target = actor.userData.targetPosition as THREE.Vector3 | undefined;
    if (target) {
      const moving = actor.position.distanceTo(target) > .035;
      actor.position.lerp(target, Math.min(1, dt * 12));
      const legs = actor.userData.legs as THREE.Mesh[] | undefined;
      if (legs) legs.forEach((leg, index) => { leg.rotation.x = moving ? Math.sin(clock.elapsedTime * 9 + index * Math.PI) * .48 : 0; });
      const arms = actor.userData.arms as THREE.Mesh[] | undefined;
      if (arms) arms.forEach((arm, index) => { arm.rotation.x = moving ? Math.sin(clock.elapsedTime * 9 + index * Math.PI + Math.PI) * .32 : 0; });
    }
  }
  if (active) {
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const speed = keys.has('ShiftLeft') ? 5 : 3.2;
    const moveForward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const moveSide = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    if (moveForward || moveSide) {
      const movement = forward.multiplyScalar(moveForward).add(right.multiplyScalar(moveSide)).normalize();
      camera.position.addScaledVector(movement, speed * dt);
    }
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -7.8, 7.8);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -7.8, 7.8);
    camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, yaw, 0);
    const now = performance.now();
    if (room && now - lastNetworkUpdate > 65 && (Math.abs(camera.position.x - lastSentX) > .08 || Math.abs(camera.position.z - lastSentZ) > .08)) {
      lastNetworkUpdate = now; lastSentX = camera.position.x; lastSentZ = camera.position.z; room.send('move', { x: camera.position.x, z: camera.position.z });
    }
  }
  renderer.render(scene, camera);
}
loop();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
