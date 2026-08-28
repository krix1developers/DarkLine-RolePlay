const express = require('express');
const app = express();
const http = require('http').createServer(app);
const { Server } = require('socket.io');
const io = new Server(http);
const path = require('path');

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Store connected players state
const players = {};

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  // 1. Initialize new player position
  players[socket.id] = { x: 0, y: 1, z: 0 };

  // 2. Send existing players list to the NEW player who just joined
  socket.emit('currentPlayers', players);

  // 3. Inform all existing players about the new player
  socket.broadcast.emit('newPlayer', { id: socket.id, ...players[socket.id] });

  // 4. Handle player movement updates
  socket.on('playerMove', (data) => {
    if (players[socket.id]) {
      players[socket.id].x = data.x;
      players[socket.id].y = data.y;
      players[socket.id].z = data.z;
      socket.broadcast.emit('playerMoved', { id: socket.id, ...data });
    }
  });

  // 5. Handle player disconnect
  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    delete players[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

const PORT = process.env.PORT || 10000;
http.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});