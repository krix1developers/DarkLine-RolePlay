// Mobile Detection & Joystick Setup
const moveInput = { forward: 0, right: 0 };
const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

if (isMobile) {
  const jumpBtn = document.getElementById('jump-btn');
  if (jumpBtn) jumpBtn.style.display = 'block';

  const zone = document.getElementById('joystick-zone');
  
  if (zone && typeof nipplejs !== 'undefined') {
    const joystick = nipplejs.create({
      zone: zone,
      mode: 'static',
      position: { left: '75px', bottom: '75px' },
      color: 'white',
      size: 110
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
  } else {
    console.error("NippleJS library failed to load from CDN.");
  }
}