// 1. Scene & Camera Setup (Russian Autumn Evening Vibe)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e272c);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);
} catch (e) {
  console.error("WebGL not supported or disabled:", e);
  alert("WebGL failed to start. Enable hardware acceleration in browser settings.");
}