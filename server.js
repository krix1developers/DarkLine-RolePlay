const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');
const fs = require('fs');

const server = http.createServer((req, res) => {
  const filePath = req.url === '/' ? '/public/index.html' : req.url;
  const extname = String(path.extname(filePath)).toLowerCase();
  
  // ADD .glb AND .gltf HERE SO NODE CAN SERVE 3D FILES
  const mimeTypes = { 
    '.html': 'text/html', 
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.glb': 'model/gltf-binary',
    '.gltf': 'model/gltf+json'
  };
  
  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(path.join(__dirname, filePath), (error, content) => {
    if (error) {
      res.writeHead(404);
      res.end('File not found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

const wss = new WebSocketServer({ server });
const players = {};

wss.on('connection', (ws) => {
  let playerId = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === 'spawn') {
        playerId = 'player_' + Math.random().toString(36).substring(2, 9);
        players[playerId] = {
          id: playerId,
          name: data.name || 'Player',
          role: data.role || 'Citizen',
          x: 0,
          y: 0.5,
          z: 0,
          color: '#' + Math.floor(Math.random() * 16777215).toString(16)
        };

        ws.send(JSON.stringify({ type: 'spawnAck', id: playerId }));
      }

      if (data.type === 'move' && playerId && players[playerId]) {
        const speed = 0.25;
        if (data.keys.KeyW) players[playerId].z -= speed;
        if (data.keys.KeyS) players[playerId].z += speed;
        if (data.keys.KeyA) players[playerId].x -= speed;
        if (data.keys.KeyD) players[playerId].x += speed;
      }

      if (data.type === 'chat' && playerId && players[playerId]) {
        const payload = JSON.stringify({
          type: 'chatMessage',
          sender: players[playerId].name,
          role: players[playerId].role,
          message: data.message
        });
        wss.clients.forEach(client => {
          if (client.readyState === 1) client.send(payload);
        });
      }
    } catch (e) {
      console.error(e);
    }
  });

  ws.on('close', () => {
    if (playerId) delete players[playerId];
  });
});

setInterval(() => {
  const payload = JSON.stringify({ type: 'stateUpdate', players });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(payload);
  });
}, 1000 / 30);

server.listen(3000, () => {
  console.log('DarkLine RolePlay online at http://localhost:3000');
});