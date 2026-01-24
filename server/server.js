const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { emit } = require('process');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = 3000;
const typerTimeouts = new Map();
const rooms = new Map();

const getRoom = (roomId) => rooms.get(roomId.toLowerCase());

const roomHasCapacity = (roomId, role) => {
  const room = getRoom(roomId.toLowerCase());
  if (!room) return true;
  if (role === 'typer') return !room.typerId;
  if (role === 'hacker') return !room.hackerId;
  return false;
};

const addClientToRoom = (roomId, socketId, role) => {
  const normalizedRoomId = roomId.toLowerCase();
  let room = getRoom(normalizedRoomId);
  if (!room) {
    room = { typerId: null, hackerId: null, createdAt: Date.now() };
    rooms.set(normalizedRoomId, room);
  }
  if (role === 'typer') {
    room.typerId = socketId;
  } else if (role === 'hacker') {
    room.hackerId = socketId;
  }
  return room;
};

const leaveRoom = (socketId, roomId) => {
  const room = getRoom(roomId);
  if (room) {
    if (room.typerId === socketId) {
      room.typerId = null;
      if (typerTimeouts.has(roomId)) {
        clearTimeout(typerTimeouts.get(roomId));
        typerTimeouts.delete(roomId);
      }
    }
    if (room.hackerId === socketId) {
      room.hackerId = null;
    }
  }
};

app.use(express.json());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST']
}));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/ping', (req, res) => {
  res.json({ msg: 'pong', from: req.ip });
});

function resetTyperTimeout(roomId) {
  if (typerTimeouts.has(roomId)) {
    clearTimeout(typerTimeouts.get(roomId));
  }
  const timeoutId = setTimeout(() => {
    const room = getRoom(roomId);
    if (room) {
      room.typerId = null;
      console.log(`Typer timeout in room ${roomId}`);
    }
  }, 60000);
  typerTimeouts.set(roomId, timeoutId);
}

app.post('/type', (req, res) => {
  const { action } = req.body;
  const clientId = req.ip;
  const roomId = (req.query.room_id || 'default').toLowerCase();
  
  console.log(`[DEBUG] /type POST received for room: ${roomId}`);

  const room = getRoom(roomId);
  console.log(`[DEBUG] Room lookup: ${room ? 'exists' : 'not found'}`)
  if (room) {
    console.log(`[DEBUG] Room state - typerId: ${room.typerId}, hackerId: ${room.hackerId}`)
  }

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  if (!room.typerId) {
    return res.status(409).json({ error: 'No typer in this room' });
  }

  resetTyperTimeout(roomId);
  
  const clientsInRoom = io.sockets.adapter.rooms.get(roomId)
  console.log(`[DEBUG] Broadcasting keystroke to room ${roomId}, clients: ${clientsInRoom ? clientsInRoom.size : 0}`)
  console.log(`[DEBUG] Clients in room:`, clientsInRoom ? Array.from(clientsInRoom) : 'none')

  io.to(roomId).emit('keystroke', { timestamp: Date.now(), roomId });
  res.json({ success: true });
});

app.post('/type/clear', (req, res) => {
  const roomId = (req.query.room_id || 'default').toLowerCase();

  const room = getRoom(roomId);

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  if (!room.typerId) {
    return res.status(409).json({ error: 'No typer in this room' });
  }

  resetTyperTimeout(roomId);

  io.to(roomId).emit('clear');
  res.json({ success: true });
});

app.get('/snippets', (req, res) => {
  const snippetsDir = path.join(__dirname, 'code-snippets');
  const files = fs.readdirSync(snippetsDir).filter(file => file.endsWith('.txt'));
  res.json(files);
});

app.get('/snippet/:filename', (req, res) => {
  const filePath = path.join(__dirname, 'code-snippets', req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'Snippet not found' });
  }
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join_room', ({ roomId, role }) => {
    const normalizedRoomId = roomId.toLowerCase();
    console.log(`Join room request: ${normalizedRoomId}, role: ${role}`);

    if (!roomId || typeof roomId !== 'string' || roomId.length === 0) {
      socket.emit('room_error', { error: 'invalid_room', message: 'Room ID is required' });
      return;
    }

    if (roomId.length > 10) {
      socket.emit('room_error', { error: 'invalid_room', message: 'Room ID must be 10 characters or less' });
      return;
    }

    if (!roomHasCapacity(normalizedRoomId, role)) {
      const errorMessage = role === 'typer'
        ? 'Room already has a typer'
        : 'Room already has a hacker';
      socket.emit('room_error', { error: 'conflict', message: errorMessage });
      return;
    }

    socket.join(normalizedRoomId);
    socket.roomId = normalizedRoomId;
    addClientToRoom(normalizedRoomId, socket.id, role);
    socket.emit('room_joined', { roomId: normalizedRoomId });
    console.log(`Client ${socket.id} joined room ${normalizedRoomId} as ${role}`);
  });

  socket.on('leave_room', ({ roomId }) => {
    const normalizedRoomId = roomId.toLowerCase();
    console.log(`Leave room request: ${normalizedRoomId}`);

    if (socket.roomId === normalizedRoomId) {
      leaveRoom(socket.id, normalizedRoomId);
      socket.leave(normalizedRoomId);
      socket.roomId = null;
      socket.emit('room_left', { roomId: normalizedRoomId });
      console.log(`Client ${socket.id} left room ${normalizedRoomId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[DEBUG] Client disconnected: ${socket.id}, was in room: ${socket.roomId || 'none'}`);
    if (socket.roomId) {
      const room = getRoom(socket.roomId);
      if (room) {
        console.log(`[DEBUG] Room ${socket.roomId} state before cleanup - typerId: ${room.typerId}, hackerId: ${room.hackerId}`);
      }
      leaveRoom(socket.id, socket.roomId);
      socket.leave(socket.roomId);
      if (room) {
        console.log(`[DEBUG] Room ${socket.roomId} state after cleanup - typerId: ${room.typerId}, hackerId: ${room.hackerId}`);
      }
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`WebSocket server attached to same port`);
});
