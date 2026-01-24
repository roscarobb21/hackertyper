# HackerTyper Architecture Documentation

## Overview

HackerTyper is a real-time multiplayer typing simulator where one user (Typer) broadcasts keystrokes to multiple connected viewers (Hacker). The application features live latency monitoring, code streaming, and a Matrix-inspired hacker aesthetic.

### Technology Stack

**Backend:**
- Node.js v20
- Express.js - REST API server
- Socket.io - WebSocket communication
- CORS - Cross-origin resource sharing

**Frontend:**
- React 18 - UI framework
- Vite - Build tool and dev server
- Socket.io-client - WebSocket client
- Recharts - Data visualization for latency charts

**Deployment:**
- Docker - Containerization
- Docker Compose - Multi-container orchestration
- HAProxy - Load balancer/proxy

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Typer Client                        │
│                  (React - Type Interface)                   │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP POST + WebSocket
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend Server                            │
│              (Node.js + Express + Socket.io)                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │ REST API     │  │ WebSocket     │  │ Code Snippet │    │
│  │ Endpoints    │  │ Broadcasting  │  │ Management   │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
└────────────────────┬────────────────────────────────────────┘
                     │ WebSocket + HTTP
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                     Hacker Clients                          │
│                (React - Code Display)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐          │
│  │   Code   │  │   Ping   │  │   WebSocket       │          │
│  │  Stream  │  │ History  │  │   Connection      │          │
│  └──────────┘  └──────────┘  └──────────────────┘          │
└─────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
evolved_hacker/
├── client/                          # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── CodeDisplay.jsx      # Code streaming display component
│   │   │   ├── PingHistory.jsx      # Latency visualization component
│   │   │   └── Typer.jsx            # Typing interface component
│   │   ├── hooks/
│   │   │   └── useWebSocket.js      # Custom WebSocket hook
│   │   ├── styles/
│   │   │   └── App.css             # Hacker theme styles
│   │   ├── App.jsx                 # Main application component
│   │   └── main.jsx                # React entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js              # Vite configuration
│
├── server/                          # Node.js backend
│   ├── code-snippets/
│   │   ├── hacking.txt             # Hacking-themed code
│   │   ├── javascript.txt          # JavaScript code snippets
│   │   └── matrix.txt              # Matrix-style code
│   ├── public/
│   ├── server.js                   # Express + Socket.io server
│   ├── Dockerfile                  # Server container image
│   ├── docker-compose.hackertyper.yaml
│   └── package.json
│
├── docker-compose.ue-proxy.yaml     # HAProxy configuration
├── haproxy.cfg                      # Proxy routing rules
├── README.md
├── quickstart.md                   # Quick start guide
└── architecture.md                  # This file
```

---

## Server Architecture

### Core Components

**server.js** (111 lines) - Main server entry point

#### Initialization

```javascript
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
```

The server creates:
1. Express app for HTTP/REST endpoints
2. HTTP server for serving static content
3. Socket.io server attached to HTTP server for WebSocket communication

#### Active Typer Management

```javascript
let activeTyperId = null;
```

The server enforces single-typer mode to prevent conflicts:
- Only one client can be the active typer at a time
- Typer ID is the client's IP address
- Auto-clears after 60 seconds of inactivity
- Returns 409 Conflict if another typer attempts to broadcast

### REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ping` | Health check endpoint |
| POST | `/type` | Broadcast keystroke to all clients |
| POST | `/type/clear` | Clear all viewer screens |
| GET | `/snippets` | List available code snippets |
| GET | `/snippet/:filename` | Fetch specific snippet content |

#### Endpoint Details

**GET /api/ping**
```javascript
app.get('/api/ping', (req, res) => {
  res.json({ msg: 'pong', from: req.ip });
});
```
- Used for health checks
- Docker healthcheck: `wget --spider http://localhost:3000/api/ping`

**POST /type**
```javascript
app.post('/type', (req, res) => {
  const clientId = req.ip;
  if (activeTyperId && activeTyperId !== clientId) {
    return res.status(409).json({ error: 'Another typer is already active' });
  }
  activeTyperId = clientId;
  resetTyperTimeout();
  io.emit('keystroke', { timestamp: Date.now() });
  res.json({ success: true });
});
```

**POST /type/clear**
```javascript
app.post('/type/clear', (req, res) => {
  const clientId = req.ip;
  if (activeTyperId && activeTyperId !== clientId) {
    return res.status(409).json({ error: 'Another typer is already active' });
  }
  activeTyperId = clientId;
  resetTyperTimeout();
  io.emit('clear');
  res.json({ success: true });
});
```

**GET /snippets**
```javascript
app.get('/snippets', (req, res) => {
  const files = fs.readdirSync(snippetsDir)
    .filter(file => file.endsWith('.txt'));
  res.json(files);
});
```

**GET /snippet/:filename**
```javascript
app.get('/snippet/:filename', (req, res) => {
  const filePath = path.join(__dirname, 'code-snippets', req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'Snippet not found' });
  }
});
```

### WebSocket Events

**Client to Server:**
- `keystroke` - Broadcast keystroke event (received via Socket.io)
- `clear` - Clear all viewers request

**Server to Client:**
- `keystroke` - Broadcast keystroke with timestamp
- `clear` - Clear screen command

#### Socket Connection Handler

```javascript
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('keystroke', () => {
    console.log('Keystroke received');
    socket.broadcast.emit('keystroke', { timestamp: Date.now() });
  });

  socket.on('clear', () => {
    console.log('Clear requested');
    io.emit('clear');
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});
```

**Note:** The server handles two types of keystroke input:
1. **REST API** (`POST /type`) - Used by the Typer component
2. **WebSocket** (`socket.on('keystroke')`) - Legacy/emergency broadcast method

### Code Snippet Management

The server serves code snippets from the `server/code-snippets/` directory:
- **hacking.txt** - Penetration testing themed code (86 lines)
- **javascript.txt** - JavaScript code examples
- **matrix.txt** - Matrix movie style code

Snippets are loaded by the client via REST API on WebSocket connection.

### Server Configuration

```javascript
const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
```

- Binds to `0.0.0.0` for Docker compatibility
- Uses port 3000 by default
- CORS enabled for all origins

---

## Client Architecture

### Component Hierarchy

```
App (Main Container)
├── CodeDisplay (Hacker role - Code tab)
├── PingHistory (Hacker role - Ping tab)
└── Typer (Typer role - Typing interface)
```

### App Component

**File:** `client/src/App.jsx` (101 lines)

**Responsibilities:**
- Application layout and navigation
- Role management (Hacker vs Typer)
- Tab navigation (Code vs Ping)
- Server URL configuration
- WebSocket connection management via hook

**State Management:**
```javascript
const [serverUrl, setServerUrl] = useState('http://localhost:3000');
const [activeTab, setActiveTab] = useState('code');
const [role, setRole] = useState('hacker');
```

**LocalStorage Persistence:**
- Server URL persisted for quick reconnection
- Role selection persisted across sessions

### useWebSocket Hook

**File:** `client/src/hooks/useWebSocket.js` (136 lines)

**Core Responsibilities:**
- WebSocket connection management
- Automatic reconnection with retry logic
- Code snippet fetching and management
- Code streaming logic
- Latency calculation and history
- Keystroke broadcasting (for Typer role)

#### State Managed

```javascript
const [connected, setConnected] = useState(false);
const [code, setCode] = useState('');
const [latency, setLatency] = useState(0);
const [snippetsLoaded, setSnippetsLoaded] = useState(false);
const [pingHistory, setPingHistory] = useState([]);
```

#### Key Functions

**fetchSnippets()**
```javascript
const fetchSnippets = async () => {
  const response = await fetch(`${url}/snippets`);
  const snippets = await response.json();
  const allSnippets = await Promise.all(
    snippets.map(async (snippet) => {
      const snippetResponse = await fetch(`${url}/snippet/${snippet}`);
      return await snippetResponse.text();
    })
  );
  codeStreamRef.current = allSnippets.join('\n');
  setSnippetsLoaded(true);
};
```

**generateNextChars()**
```javascript
const generateNextChars = () => {
  const charsToAdd = Math.floor(Math.random() * 3) + 3;
  let nextChunk = '';
  if (codeStreamRef.current.length > 0) {
    nextChunk = codeStreamRef.current.substring(
      positionRef.current,
      positionRef.current + charsToAdd
    );
    positionRef.current += charsToAdd;
    if (positionRef.current >= codeStreamRef.current.length) {
      positionRef.current = 0;
    }
  }
  return nextChunk;
};
```

- Generates 3-5 random characters per keystroke
- Cycles through code snippets in a loop
- Uses refs to persist position across renders

**emitKeystroke()**
```javascript
const emitKeystroke = async () => {
  await fetch(`${url}/type`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'keystroke' })
  });
};
```

#### WebSocket Event Handlers

```javascript
socket.on('keystroke', (data) => {
  if (data.timestamp) {
    const ping = Date.now() - data.timestamp;
    setLatency(ping);
    setPingHistory(prev => [...prev, { timestamp: Date.now(), latency: ping }]);
  }
  const nextChunk = generateNextChars();
  if (nextChunk) {
    setCode(prev => prev + nextChunk);
  }
});

socket.on('clear', () => {
  resetCode();
});
```

#### Connection Configuration

```javascript
const socket = io(getUrl(), {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000
});
```

### CodeDisplay Component

**File:** `client/src/components/CodeDisplay.jsx` (51 lines)

**Features:**
- Displays streaming code with auto-scroll
- Connection status indicator
- Real-time latency display with color coding
- Loading dots animation

**Latency Color Coding:**
- Green (< 50ms) - Low latency
- Yellow (50-150ms) - Medium latency
- Red (> 150ms) - High latency

### PingHistory Component

**File:** `client/src/components/PingHistory.jsx` (121 lines)

**Features:**
- Live latency chart using Recharts
- Detailed ping history table
- CSV export functionality
- Color-coded status badges

**Data Visualization:**
```javascript
const chartData = pingHistory.map((entry, index) => ({
  index: index + 1,
  latency: entry.latency,
  color: getLineColor(entry.latency)
}));
```

**CSV Export:**
```javascript
const exportToCSV = () => {
  const csvContent = [
    'timestamp,latency',
    ...pingHistory.map(entry => {
      const isoTimestamp = new Date(entry.timestamp).toISOString();
      return `${isoTimestamp},${entry.latency}`;
    })
  ].join('\n');
  // Download logic
};
```

### Typer Component

**File:** `client/src/components/Typer.jsx` (70 lines)

**Features:**
- Text input area for typing
- Connection status display
- Typing indicator animation
- Clear screen functionality

**Input Handler:**
```javascript
const handleInputChange = async (e) => {
  const newText = e.target.value;
  setText(newText);
  setIsTyping(true);
  await emitKeystroke();
};
```

---

## Data Flow

### Keystroke Flow (Typer → Hacker)

```
1. Typer types in textarea
   ↓
2. handleInputChange() triggered
   ↓
3. emitKeystroke() called (HTTP POST /type)
   ↓
4. Server validates typer ID
   ↓
5. Server broadcasts via Socket.io (io.emit 'keystroke')
   ↓
6. All Hacker clients receive event
   ↓
7. generateNextChars() creates code chunk
   ↓
8. setCode() updates display
   ↓
9. Auto-scroll to bottom of display
```

### Latency Calculation

```
1. Server sends timestamp with keystroke
   { timestamp: 1706123456789 }
   ↓
2. Client receives keystroke
   ↓
3. Calculate: current_time - timestamp
   ↓
4. Update latency state
   ↓
5. Add to ping history
   ↓
6. Update chart and table
```

### Connection Flow

```
1. App mounts
   ↓
2. useWebSocket hook initializes
   ↓
3. Socket.io client connects
   ↓
4. Socket.on('connect') fires
   ↓
5. fetchSnippets() loads code snippets
   ↓
6. setConnected(true)
   ↓
7. UI shows "CONNECTED" status
```

---

## Styling Architecture

**File:** `client/src/styles/App.css` (513 lines)

### Theme

- **Background**: Black (`#000`)
- **Primary Color**: Green (`#0f0`)
- **Font**: Courier New monospace

### Key Styles

**Header:**
- Flexbox layout
- Glow effects on text
- Responsive sizing

**Code Display:**
- Auto-scroll container
- Custom scrollbar styling
- Syntax highlighting (simple green)

**Latency Indicators:**
- Dynamic color classes (low/medium/high)
- Text glow effects

**Tables:**
- Sticky headers
- Row hover effects
- Status badges

**Animations:**
- Blink cursor
- Button hover glow
- Typing indicator blink

---

## Deployment Architecture

### Docker Containerization

**Server Dockerfile** (`server/Dockerfile`)
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD wget --spider http://localhost:3000/api/ping
CMD ["node", "server.js"]
```

**Features:**
- Alpine Linux base for minimal size
- Healthcheck endpoint integration
- Port 3000 exposure
- Auto-restart on failure

### Docker Compose Services

**hackertyper-server** (`server/docker-compose.hackertyper.yaml`)
```yaml
services:
  hackertyper-server:
    image: reg.lasting.space/flex/hackertyper-server:latest
    networks:
      traffic_net:
        ipv4_address: 192.168.72.166
    healthcheck:
      test: /bin/sh -c "wget --spider http://localhost:3000/api/ping"
      interval: 10s
      retries: 5
```

**ue-proxy** (`docker-compose.ue-proxy.yaml`)
```yaml
services:
  ue-proxy:
    image: haproxy:2.8-alpine
    network_mode: container:Flex-Space-UE
    volumes:
      - ./haproxy.cfg:/usr/local/etc/haproxy/haproxy.cfg:ro
```

### HAProxy Configuration

**File:** `haproxy.cfg`
```
frontend hackertyper-in
  bind *:3000
  default_backend hackertyper-servers

backend hackertyper-servers
  server hackertyper 192.168.72.166:3000 check
```

**Purpose:**
- Proxies traffic from UE container to backend
- Health checks on backend
- TCP mode for WebSocket support

### Network Architecture

```
Flex-Space-UE (Container)
  └── ue-proxy (HAProxy on :3000)
      └── traffic_net (192.168.72.128/26)
          └── hackertyper-server (192.168.72.166:3000)
```

**Network Details:**
- Bridge network: `rfsim5g-oai-traffic-net`
- Subnet: `192.168.72.128/26`
- Backend IP: `192.168.72.166`

---

## Security Considerations

### Current Implementation

- **CORS**: Enabled for all origins (`*`)
- **Authentication**: None (trust by IP)
- **Encryption**: None (plain HTTP/WebSocket)
- **Input Validation**: Basic type checking only

### Recommendations for Production

1. **CORS**: Restrict to specific origins
2. **Authentication**: Implement JWT or session-based auth
3. **HTTPS**: Enable TLS/WSS for encrypted communication
4. **Rate Limiting**: Prevent abuse of typing endpoint
5. **Input Sanitization**: Validate snippet filenames
6. **Secrets Management**: Environment variables for sensitive config

---

## Performance Characteristics

### Scalability

**Current Limits:**
- Single typer enforced at a time
- All-in-one broadcast (no sharding)
- Latency calculated per keystroke

**Estimated Capacity:**
- 10-50 concurrent hacker clients (typoing)
- 1 typer per session
- Sub-50ms latency on local network

### Optimization Opportunities

1. **WebSocket Rooms**: Support multiple independent sessions
2. **Message Batching**: Debounce rapid keystrokes
3. **Code Chunk Caching**: Pre-generate chunks for performance
4. **Lazy Loading**: Load snippets on-demand
5. **Connection Pooling**: Reuse HTTP connections for /type endpoint

---

## Troubleshooting Guide

### Common Issues

**WebSocket Connection Failures**
- Check server is running on port 3000
- Verify CORS configuration
- Check firewall settings
- Review browser console for errors

**High Latency**
- Network congestion
- Server under load
- Distance between client/server
- Check ping via `/api/ping` endpoint

**Code Not Streaming**
- Verify snippets loaded (check `snippetsLoaded` state)
- Check server logs for keystroke events
- Ensure typer role selected
- Verify activeTyperId in server state

---

## Future Enhancements

1. **Multi-session support**: Allow multiple independent typing sessions
2. **Recording**: Save and replay typing sessions
3. **Custom snippets**: User-uploaded code snippets
4. **Real-time collaboration**: Multiple concurrent typers
5. **Audio feedback**: Sound effects on keystrokes
6. **Themes**: Customizable color schemes
7. **Admin panel**: Monitor connected clients and sessions
8. **Mobile support**: Responsive touch interface

---

## API Reference

### REST Endpoints

#### GET /api/ping
Health check endpoint.

**Response:**
```json
{ "msg": "pong", "from": "::ffff:127.0.0.1" }
```

#### POST /type
Broadcast keystroke to all connected clients.

**Request Body:**
```json
{ "action": "keystroke" }
```

**Response:**
```json
{ "success": true }
```

**Error (409):**
```json
{ "error": "Another typer is already active" }
```

#### POST /type/clear
Clear all viewer screens.

**Response:**
```json
{ "success": true }
```

#### GET /snippets
List available code snippet files.

**Response:**
```json
["hacking.txt", "javascript.txt", "matrix.txt"]
```

#### GET /snippet/:filename
Fetch content of a specific code snippet.

**Response:** Raw text content of the file

**Error (404):**
```json
{ "error": "Snippet not found" }
```

### WebSocket Events

#### Server → Client

**keystroke**
```json
{
  "timestamp": 1706123456789
}
```

**clear**
No payload

#### Client → Server

**keystroke**
No payload (legacy/emergency broadcast)

**clear**
No payload

---

## Development Notes

### Adding New Code Snippets

1. Create `.txt` file in `server/code-snippets/`
2. Add your code content
3. Restart server
4. Snippet automatically available on next client connection

### Styling Customization

Edit `client/src/styles/App.css`:
- Primary color: Replace `#0f0` with desired hex
- Font family: Change `Courier New` in `body` selector
- Glow effects: Adjust `box-shadow` and `text-shadow` values

### Server Configuration

Edit `server/server.js`:
```javascript
const PORT = 3000;  // Change port
```

Edit `client/vite.config.js`:
```javascript
server: {
  host: '0.0.0.0',
  port: 5173  // Change dev server port
}
```
