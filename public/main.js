const socket = typeof io !== 'undefined' ? io() : null;
const otherPlayers = {};

// 1. Scene & Camera Setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111625); // Dark blue night sky

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 2. Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(50, 100, 50);
scene.add(dirLight);

// 3. City Map Setup
const mapGroup = new THREE.Group();
scene.add(mapGroup);

// Main Ground Base
const groundGeo = new THREE.PlaneGeometry(500, 500);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x152213 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.05;
mapGroup.add(ground);

// Main Roads
const roadMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(30, 500), roadMat);
mainRoad.rotation.x = -Math.PI / 2;
mapGroup.add(mainRoad);

const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(500, 30), roadMat);
crossRoad.rotation.x = -Math.PI / 2;
crossRoad.position.y = 0.01;
mapGroup.add(crossRoad);

// Build City Blocks
function buildCityBlock(offsetX, offsetZ) {
  const buildingColors = [0x2c3e50, 0x34495e, 0x1a252f, 0x4a5568];
  
  for (let x = -1; x <= 1; x += 2) {
    for (let z = -1; z <= 1; z += 2) {
      const height = Math.floor(Math.random() * 30) + 15;
      const geo = new THREE.BoxGeometry(20, height, 20);
      const color = buildingColors[Math.floor(Math.random() * buildingColors.length)];
      const mat = new THREE.MeshStandardMaterial({ color: color });
      
      const building = new THREE.Mesh(geo, mat);
      building.position.set(offsetX + x * 25, height / 2, offsetZ + z * 25);
      mapGroup.add(building);

      // Lighted window accents
      const accentGeo = new THREE.BoxGeometry(20.2, 1, 20.2);
      const accentMat = new THREE.MeshBasicMaterial({ color: 0x00d2ff });
      const accent = new THREE.Mesh(accentGeo, accentMat);
      accent.position.set(offsetX + x * 25, height - 2, offsetZ + z * 25);
      mapGroup.add(accent);
    }
  }
}

// Generate buildings in 4 quadrants
buildCityBlock(45, 45);
buildCityBlock(-45, 45);
buildCityBlock(45, -45);
buildCityBlock(-45, -45);

// 4. Local Player Mesh (Green)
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

// Helper for Remote Players (Red)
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
      if (id !== socket.id) {
        createOtherPlayer(id, serverPlayers[id]);
      }
    });
  });

  socket.on('newPlayer', (data) => {
    createOtherPlayer(data.id, data);
  });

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

// 6. Player Controls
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

// 7. Render Loop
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