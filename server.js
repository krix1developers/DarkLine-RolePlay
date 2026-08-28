import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

// 1. Setup Socket & Scene
const socket = io();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa0a0a0);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Lights & Floor
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(5, 10, 7.5);
scene.add(light);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// 2. Player Cube
const player = new THREE.Mesh(
  new THREE.BoxGeometry(1, 2, 1),
  new THREE.MeshStandardMaterial({ color: 0x00ff00 })
);
player.position.y = 1;
scene.add(player);

camera.position.set(0, 3, 5);
player.add(camera);

// 3. Inputs (Keyboard + Mobile Joystick)
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

const moveInput = { forward: 0, right: 0 };
const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

if (isMobile) {
  document.getElementById('jump-btn').style.display = 'block';

  const joystick = nipplejs.create({
    zone: document.getElementById('joystick-zone'),
    mode: 'static',
    position: { left: '60px', bottom: '60px' },
    color: 'white',
    size: 100
  });

  joystick.on('move', (evt, data) => {
    if (data && data.vector) {
      moveInput.forward = data.vector.y;
      moveInput.right = data.vector.x;
    }
  });

  joystick.on('end', () => {
    moveInput.forward = 0;
    moveInput.right = 0;
  });
}

// 4. Movement Logic
const clock = new THREE.Clock();

function updateMovement(deltaTime) {
  const speed = 5.0;
  let moveZ = moveInput.forward;
  let moveX = moveInput.right;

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

// 5. Game Loop
function animate() {
  requestAnimationFrame(animate);
  const deltaTime = clock.getDelta();
  updateMovement(deltaTime);
  renderer.render(scene, camera);
}
animate();