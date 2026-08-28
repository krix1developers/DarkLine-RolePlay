// Helper function to create red player meshes for other players
function createOtherPlayer(id, pos) {
  if (otherPlayers[id]) return;
  const otherGeo = new THREE.BoxGeometry(1, 2, 1);
  const otherMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const otherMesh = new THREE.Mesh(otherGeo, otherMat);
  otherMesh.position.set(pos.x || 0, pos.y || 1, pos.z || 0);
  scene.add(otherMesh);
  otherPlayers[id] = otherMesh;
}

// 5. Multiplayer Real-time Sync
if (socket) {
  // Spawn all players who were ALREADY in the game when you joined
  socket.on('currentPlayers', (serverPlayers) => {
    Object.keys(serverPlayers).forEach((id) => {
      if (id !== socket.id) {
        createOtherPlayer(id, serverPlayers[id]);
      }
    });
  });

  // Spawn a newly connected player when they join after you
  socket.on('newPlayer', (data) => {
    createOtherPlayer(data.id, data);
  });

  // Move existing players in real-time
  socket.on('playerMoved', (data) => {
    if (!otherPlayers[data.id]) {
      createOtherPlayer(data.id, data);
    } else {
      otherPlayers[data.id].position.set(data.x, data.y, data.z);
    }
  });

  // Despawn players when they leave
  socket.on('playerDisconnected', (id) => {
    if (otherPlayers[id]) {
      scene.remove(otherPlayers[id]);
      delete otherPlayers[id];
    }
  });
}