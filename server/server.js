const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = 3000;

app.use(express.json());
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST']
}));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/ping', (req, res) => {
  res.json({ msg: 'pong', from: req.ip });
});

app.get('/type', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'type.html'));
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

  socket.on('keystroke', () => {
    console.log('Keystroke received');
    socket.broadcast.emit('keystroke', {
      timestamp: Date.now()
    });
  });

  socket.on('clear', () => {
    console.log('Clear requested');
    io.emit('clear');
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`WebSocket server attached to same port`);
});
