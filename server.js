// Check if THREE loaded properly
if (typeof THREE === 'undefined') {
  console.error('Three.js failed to load!');
}

const socket = typeof io !== 'undefined' ? io() : null;

// 1. Setup Scene & Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 2. Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);

// 3. Ground Grid
const gridHelper = new THREE.GridHelper(100, 50, 0x00ff00, 0x444444);
gridHelper.position.y = 0;
scene.add(gridHelper);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x111111 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.01;
scene.add(floor);

// 4. Player Mesh (Green Capsule/Box)
const playerGroup = new THREE.Group();
scene.add(playerGroup);

const playerGeo = new THREE.BoxGeometry(1, 2, 1);
const playerMat = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
const playerMesh = new THREE.Mesh(playerGeo, playerMat);
playerMesh.position.y = 1;
playerGroup.add(playerMesh);

// Position Camera behind Player
camera.position.set(0, 4, 6);
camera.lookAt(0, 1, 0);
playerGroup.add(camera);

// 5. Inputs (Touch Joystick & Keyboard)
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

// 6. Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const deltaTime = clock.getDelta();
  
  const speed = 6.0;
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