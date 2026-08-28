import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const socket = io();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa0a0a0);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Lighting & Floor
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(5, 10, 7.5);
scene.add(light);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// Player Mesh
const player = new THREE.Mesh(
  new THREE.BoxGeometry(1, 2, 1),
  new THREE.MeshStandardMaterial({ color: 0x00ff00 })
);
player.position.y = 1;
scene.add(player);

camera.position.set(0, 3, 5);
player.add(camera);

// PC Keyboard Inputs
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// Pure Native Touch Joystick Handler
const moveInput = { forward: 0, right: 0 };

const base = document.getElementById('joystick-base');
const stick = document.getElementById('joystick-stick');

if (base && stick) {
  let activeTouchId = null;
  const maxRadius = 40; // Max distance stick can slide from center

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

        // Normalize movement values between -1 and 1
        moveInput.right = deltaX / maxRadius;
        moveInput.forward = -deltaY / maxRadius; // Invert Y axis for 3D forward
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

// Update Loop
const clock = new THREE.Clock();

function updateMovement(deltaTime) {
  const speed = 5.0;
  let moveZ = moveInput.forward;
  let moveX = moveInput.right;

  // PC Keyboard fallbacks
  if (keys['KeyW']) moveZ = 1;
  if (keys['KeyS']) moveZ = -1;
  if (keys['KeyA']) moveX = -1;
  if (keys['KeyD']) moveX = 1;

  if (moveZ !== 0 || moveX !== 0) {
    player.translateZ(-moveZ * speed * deltaTime);
    player.translateX(moveX * speed * deltaTime);

    socket.emit('playerMove', {
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      ry: player.rotation.y
    });
  }
}

function animate() {
  requestAnimationFrame(animate);
  const deltaTime = clock.getDelta();
  updateMovement(deltaTime);
  renderer.render(scene, camera);
}
animate();