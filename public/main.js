const socket = typeof io !== 'undefined' ? io() : null;
const otherPlayers = {};

// 1. Scene & Camera Setup (Russian Autumn Evening Vibe)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e272c); // Misty twilight sky

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 2. Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffd1a4, 0.8); // Warm sunset light
dirLight.position.set(40, 60, 40);
scene.add(dirLight);

// 3. CRMP Map (Russian District)
const mapGroup = new THREE.Group();
scene.add(mapGroup);

// Asphalt Ground
const groundGeo = new THREE.PlaneGeometry(500, 500);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.9 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.05;
mapGroup.add(ground);

// Main Russian Street Intersection
const roadMat = new THREE.MeshStandardMaterial({ color: 0x1f1f1f, roughness: 0.8 });
const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(35, 500), roadMat);
mainRoad.rotation.x = -Math.PI / 2;
mapGroup.add(mainRoad);

const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(500, 35), roadMat);
crossRoad.rotation.x = -Math.PI / 2;
crossRoad.position.y = 0.01;
mapGroup.add(crossRoad);

// Road Markings (Double White Line)
const lineMat = new THREE.MeshBasicMaterial({ color: 0xdddddd });
const line1 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 500), lineMat);
line1.rotation.x = -Math.PI / 2;
line1.position.y = 0.02;
mapGroup.add(line1);

// Builder function for Khrushchyovka Apartment Blocks
function buildKhrushchyovka(x, z, rotationY = 0) {
  const buildingGroup = new THREE.Group();
  
  // Concrete Main Body (Grey/Beige panel look)
  const bodyGeo = new THREE.BoxGeometry(30, 18, 12);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xa39e93, roughness: 0.7 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 9;
  buildingGroup.add(body);

  // Flat Roof Accent
  const roofGeo = new THREE.BoxGeometry(31, 1, 13);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4a4a4a });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 18.5;
  buildingGroup.add(roof);

  // Lit Windows Grid
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xffe28a });
  for (let floor = 2; floor <= 16; floor += 4) {
    for (let win = -12; win <= 12; win += 6) {
      if (Math.random() > 0.3) { // Random lit windows
        const winGeo = new THREE.PlaneGeometry(1.8, 1.8);
        const winMesh = new THREE.Mesh(winGeo, windowMat);
        winMesh.position.set(win, floor, 6.01);
        buildingGroup.add(winMesh);
      }
    }
  }

  buildingGroup.position.set(x, 0, z);
  buildingGroup.rotation.y = rotationY;
  mapGroup.add(buildingGroup);
}

// Build Residential Microdistrict
buildKhrushchyovka(40, 40, 0);
buildKhrushchyovka(40, 80, 0);
buildKhrushchyovka(-40, 40, Math.PI / 2);
buildKhrushchyovka(-40, -40, Math.PI / 2);
buildKhrushchyovka(40, -40, 0);

// 4. Local Player Mesh
const playerGroup = new THREE.Group();
scene.add(playerGroup);

const playerGeo = new THREE.BoxGeometry(1, 2, 1);
const playerMat = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
const playerMesh = new THREE.Mesh(playerGeo, playerMat);
playerMesh.position.y = 1;
playerGroup.add(playerMesh);

camera.position.set(0, 4, 7);
camera.lookAt(0, 1, 0);
playerGroup.add(camera);

// Remote Players
function createOtherPlayer(id, pos) {
  if (otherPlayers[id]) return;
  const otherGeo = new THREE.BoxGeometry(1, 2, 1);
  const otherMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const otherMesh = new THREE.Mesh(otherGeo, otherMat);
  otherMesh.position.set(pos ? pos.x || 0 : 0, pos ? pos.y || 1 : 1, pos ? pos.z || 0 : 0);
  scene.add(otherMesh);
  otherPlayers[id] = otherMesh;
}

// 5. Multiplayer Handlers
if (socket) {
  socket.on('currentPlayers', (serverPlayers) => {
    Object.keys(serverPlayers).forEach((id) => {
      if (id !== socket.id) createOtherPlayer(id, serverPlayers[id]);
    });
  });

  socket.on('newPlayer', (data) => createOtherPlayer(data.id, data));

  socket.on('playerMoved', (data) => {
    if (!otherPlayers[data.id]) {
      createOtherPlayer(data.id, data);
    } else {
      otherPlayers[data.id].position.set(data.x, data.y, data.z);
    }
  });

  socket.on('playerDisconnected', (id) => {
    if (otherPlayers[id]) {
      scene.remove(otherPlayers[id]);
      delete otherPlayers[id];
    }
  });
}

// 6. Touch & PC Controls
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

const moveInput = { forward: 0, right: 0 };
const base = document.getElementById('joystick-base');
const stick = document.getElementById('joystick-stick');

if (base && stick) {
  let activeTouchId = null;
  const maxRadius = 40;

  const handleTouchMove = (e) => {
    for (let touch of e.changedTouches) {
      if (touch.identifier === activeTouchId) {
        const rect = base.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        let deltaX = touch.clientX - centerX;
        let deltaY = touch.clientY - centerY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        if (distance > maxRadius) {
          deltaX = (deltaX / distance) * maxRadius;
          deltaY = (deltaY / distance) * maxRadius;
        }

        stick.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
        moveInput.right = deltaX / maxRadius;
        moveInput.forward = -deltaY / maxRadius;
      }
    }
  };

  const handleTouchEnd = (e) => {
    for (let touch of e.changedTouches) {
      if (touch.identifier === activeTouchId) {
        activeTouchId = null;
        stick.style.transform = `translate(0px, 0px)`;
        moveInput.forward = 0;
        moveInput.right = 0;
      }
    }
  };

  base.addEventListener('touchstart', (e) => {
    if (activeTouchId === null) {
      const touch = e.changedTouches[0];
      activeTouchId = touch.identifier;
      handleTouchMove(e);
    }
  });

  window.addEventListener('touchmove', handleTouchMove, { passive: false });
  window.addEventListener('touchend', handleTouchEnd);
  window.addEventListener('touchcancel', handleTouchEnd);
}

// 7. Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const deltaTime = clock.getDelta();
  
  const speed = 10.0;
  let moveZ = moveInput.forward;
  let moveX = moveInput.right;

  if (keys['KeyW']) moveZ = 1;
  if (keys['KeyS']) moveZ = -1;
  if (keys['KeyA']) moveX = -1;
  if (keys['KeyD']) moveX = 1;

  if (moveZ !== 0 || moveX !== 0) {
    playerGroup.translateZ(-moveZ * speed * deltaTime);
    playerGroup.translateX(moveX * speed * deltaTime);

    if (socket) {
      socket.emit('playerMove', {
        x: playerGroup.position.x,
        y: playerGroup.position.y,
        z: playerGroup.position.z
      });
    }
  }

  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});