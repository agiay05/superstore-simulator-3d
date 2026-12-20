import * as THREE from 'three';
import { STARTING_CASH } from '@marketverse/shared';
import { connectStore, type StoreRoom } from './network';

const root = document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML = `
<div class="hud">
  <header>
    <div class="brand"><i>◆</i> MARKETVERSE 3D</div>
    <div class="stats"><span>ДЕНЬ <b>01</b></span><span>КАССА <b id="cash">$40</b></span><span>ЗАПАС <b id="stock">0</b></span><span>ГОСТИ <b id="customers">0</b></span></div>
  </header>
  <div class="objective"><b>● МАГАЗИН ОТКРЫТ</b><small id="hint">E — принять поставку или обслужить покупателя</small></div>
  <div id="inventory" style="position:absolute;right:18px;top:104px;z-index:4;display:flex;flex-direction:column;gap:6px;max-width:190px;padding:12px 14px;border:1px solid #ffffff24;border-radius:12px;background:#101b1bd9;color:#eef5ed;font:12px system-ui;backdrop-filter:blur(12px)"><b style="letter-spacing:1px;color:#a8c8b3">ТОВАРЫ НА ПОЛКАХ</b><div id="inventory-list">Пока пусто</div></div>
  <div class="cross">＋</div>
  <div class="bottom"><button id="action">E　ВЗАИМОДЕЙСТВИЕ</button><div class="help">WASD — движение　 МЫШЬ — обзор　 SHIFT — бег</div></div>
  <div class="toast" id="toast"></div>
  <div class="mobile"><button data-k="KeyW">▲</button><br><button data-k="KeyA">◀</button><button data-k="KeyS">▼</button><button data-k="KeyD">▶</button></div>
  <div class="start" id="start"><section><div class="eyebrow">YOUR STORE. YOUR STORY.</div><input id="room-code" maxlength="12" placeholder="КОД КОМНАТЫ (необязательно)"><h1>ТВОЙ МАГАЗИН.<br><em>ТВОИ ПРАВИЛА.</em></h1><p>Принимай поставки, следи за запасами и обслуживай покупателей вместе с друзьями.</p><button id="play">ОТКРЫТЬ МАГАЗИН　→</button></section></div>
</div>`;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c5c6');
scene.fog = new THREE.Fog('#a9c5c6', 18, 48);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 1.7, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
root.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x354039, 2));
const sun = new THREE.DirectionalLight(0xffedcf, 3);
sun.position.set(-5, 10, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

const material = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: .72 });
function block(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
block(18, .2, 18, '#c5b9a2', 0, -.12, 0);
block(18, 5, .25, '#d7ded6', 0, 2.4, -9);
block(.25, 5, 18, '#d7ded6', -9, 2.4, 0);
block(.25, 5, 18, '#d7ded6', 9, 2.4, 0);
block(18, .18, 18, '#f2eee4', 0, 5, 0);
for (let i = -1; i <= 1; i++) {
  block(3.2, 2.5, .12, '#243b39', i * 5, 2.2, -8.84);
  block(3.05, 2.32, .08, '#a9c5c6', i * 5, 2.2, -8.75);
}
for (let r = 0; r < 2; r++) {
  const x = r ? -3.2 : 3.2;
  block(3.2, .12, 1, '#3c5149', x, .35, -1.7);
  for (let level = 0; level < 3; level++) {
    block(3.2, .1, .95, '#3c5149', x, .75 + level * .85, -1.7);
    block(3.22, .06, .08, '#c59a60', x, .82 + level * .85, -1.22);
    for (let j = 0; j < 7; j++) block(.28, .35, .28, ['#d36d51', '#e4b64d', '#719a76', '#8c81b7'][(j + level) % 4], x - 1.3 + j * .43, 1 + level * .85, -1.7);
  }
}
const delivery = block(.85, .65, .7, '#bd8a50', -5, .36, 3.8);
block(.87, .07, .72, '#e6c58d', -5, .72, 3.8);
const till = block(2.4, 1.05, 1.1, '#435c54', 0, .53, 5);
block(.45, .3, .38, '#172c2a', -.65, 1.2, 4.8);

const remotePlayers = new Map<string, THREE.Group>();
const customers = new Map<string, THREE.Group>();
function makePerson(color: string, hairColor = '#3b302b') {
  const group = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.29, .62, 4, 8), material(color));
  torso.position.y = .8;
  const face = new THREE.Mesh(new THREE.SphereGeometry(.23, 16, 12), material('#d7a47f'));
  face.position.y = 1.45;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.235, 16, 10), material(hairColor));
  hair.position.y = 1.58;
  group.add(torso, face, hair); scene.add(group); return group;
}
function applyRemotePlayer(data: { sessionId: string; x: number; z: number; skin?: string }) {
  if (data.sessionId === room?.sessionId) return;
  const colors: Record<string, string> = { moss: '#668f70', ocean: '#6686a1', sunset: '#bd795e', violet: '#8875ad' };
  let avatar = remotePlayers.get(data.sessionId);
  if (!avatar) { avatar = makePerson(colors[data.skin ?? 'moss'] ?? colors.moss, '#302a27'); remotePlayers.set(data.sessionId, avatar); }
  avatar.position.set(data.x, 0, data.z);
}
function applyCustomer(data: { id: string; x: number; z: number }) {
  let shopper = customers.get(data.id);
  if (!shopper) {
    const palette = ['#6686a1', '#a16e62', '#8a9368', '#8775a6'];
    const index = [...data.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % palette.length;
    shopper = makePerson(palette[index]); customers.set(data.id, shopper);
  }
  shopper.position.set(data.x, 0, data.z);
}

let cash = STARTING_CASH;
let stock = 0;
let active = false;
let yaw = 0;
let pitch = 0;
let room: StoreRoom | null = null;
const keys = new Set<string>();
const toast = document.querySelector<HTMLElement>('#toast')!;
function notify(message: string) {
  toast.textContent = message; toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 1900);
}
function updateStore(state: { cash: number; stock: number; customers: number; waiting: number; inventory?: Array<{ id: string; name: string; price: number; amount: number }> }) {
  cash = state.cash; stock = state.stock;
  document.querySelector('#cash')!.textContent = '$' + cash;
  document.querySelector('#stock')!.textContent = String(stock);
  document.querySelector('#customers')!.textContent = String(state.customers);
  const inventoryList = document.querySelector<HTMLElement>('#inventory-list')!;
  inventoryList.innerHTML = state.inventory?.map((product) => `<div style="display:flex;justify-content:space-between;gap:14px;padding-top:5px"><span>${product.name}</span><b>${product.amount} шт.</b></div>`).join('') || 'Пока пусто';
  document.querySelector('#hint')!.textContent = state.waiting > 0
    ? 'Покупатель ждёт на кассе — подойди и нажми E.'
    : stock > 0 ? 'Покупатели выбирают товары. Следи за очередью.' : 'Запасы закончились — принеси поставку к коробке.';
}
function act() {
  if (!room) { notify('Нет подключения к игровой комнате.'); return; }
  if (camera.position.distanceTo(delivery.position) < 3) room.send('restock');
  else if (camera.position.distanceTo(till.position) < 3) room.send('checkout');
  else notify('Подойди к коробке поставки или к кассе.');
}

document.querySelector('#play')!.addEventListener('click', async () => {
  const field = document.querySelector<HTMLInputElement>('#room-code')!;
  const code = field.value.trim().toUpperCase() || Math.random().toString(36).slice(2, 7).toUpperCase();
  const button = document.querySelector<HTMLButtonElement>('#play')!;
  button.disabled = true; button.textContent = 'ПОДКЛЮЧЕНИЕ...';
  try {
    room = await connectStore(code, 'Игрок');
    room.onMessage('store-update', updateStore);
    room.onMessage('notice', (data: { message: string }) => notify(data.message));
    room.onMessage('players', (list: Array<{ sessionId: string; x: number; z: number; skin: string }>) => list.forEach(applyRemotePlayer));
    room.onMessage('player-state', applyRemotePlayer);
    room.onMessage('player-left', (data: { sessionId: string }) => {
      const avatar = remotePlayers.get(data.sessionId);
      if (avatar) { scene.remove(avatar); remotePlayers.delete(data.sessionId); }
    });
    room.onMessage('customers', (list: Array<{ id: string; x: number; z: number }>) => list.forEach(applyCustomer));
    room.onMessage('customer-state', applyCustomer);
    room.onMessage('customer-left', (data: { id: string }) => {
      const shopper = customers.get(data.id);
      if (shopper) { scene.remove(shopper); customers.delete(data.id); }
    });
    room.send('sync');
    notify('Онлайн-комната: ' + code);
  } catch {
    notify('Сервер пока недоступен. Проверь адрес сервера.');
    button.disabled = false; button.textContent = 'ПОПРОБОВАТЬ СНОВА →'; return;
  }
  active = true; document.querySelector('#start')!.classList.add('hide');
  if (matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock();
});
document.querySelector('#action')!.addEventListener('click', act);
addEventListener('keydown', event => { keys.add(event.code); if (event.code === 'KeyE' && active) act(); });
addEventListener('keyup', event => keys.delete(event.code));
renderer.domElement.addEventListener('click', () => {
  if (active && matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock();
});
addEventListener('mousemove', event => {
  if (document.pointerLockElement === renderer.domElement) {
    yaw -= event.movementX * .002;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * .002, -1.1, 1.1);
  }
});
document.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(button => {
  button.addEventListener('touchstart', event => { event.preventDefault(); keys.add(button.dataset.k!); }, { passive: false });
  button.addEventListener('touchend', () => keys.delete(button.dataset.k!));
  button.addEventListener('touchcancel', () => keys.delete(button.dataset.k!));
});

let lastNetworkUpdate = 0;
let lastSentX = camera.position.x;
let lastSentZ = camera.position.z;
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .04);
  if (active) {
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const speed = keys.has('ShiftLeft') ? 5 : 3.2;
    if (keys.has('KeyW')) camera.position.addScaledVector(forward, speed * dt);
    if (keys.has('KeyS')) camera.position.addScaledVector(forward, -speed * dt);
    if (keys.has('KeyA')) camera.position.addScaledVector(right, -speed * dt);
    if (keys.has('KeyD')) camera.position.addScaledVector(right, speed * dt);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -7.8, 7.8);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -7.8, 7.8);
    camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, yaw, 0);
    const now = performance.now();
    if (room && now - lastNetworkUpdate > 65 &&
      (Math.abs(camera.position.x - lastSentX) > .08 || Math.abs(camera.position.z - lastSentZ) > .08)) {
      lastNetworkUpdate = now; lastSentX = camera.position.x; lastSentZ = camera.position.z;
      room.send('move', { x: camera.position.x, z: camera.position.z });
    }
  }
  renderer.render(scene, camera);
}
loop();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
});
