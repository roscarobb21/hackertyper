# HackerTyper V2 - Project Scope & Completion

## Application Scope

HackerTyper is a real-time keystroke broadcasting system that simulates a "hacker" code typing experience.

### Core Functionality
- **Typing Interface:** Users type in a textarea at `http://localhost:3000/type`
- **Real-time Broadcasting:** Keystrokes trigger WebSocket events to all connected viewers
- **Independent Code Generation:** Each viewer generates 3-5 random characters per keystroke from pre-fetched code snippets
- **Latency Display:** Real-time ping calculation with color coding (green/yellow/red)
- **Multi-client Support:** Multiple viewers can connect simultaneously, each tracking its own position

### Architecture
```
Typing Interface (port 3000)
    ↓ WebSocket triggers
Server (Express + Socket.IO, port 3000)
    ↓ Broadcasts with timestamp
Viewer Clients (React + Vite, port 5173)
    ↓ Fetch snippets, generate code, display latency
```

---

## Completed Tasks

### 1. Initial Implementation (from plan_next.md)
- [x] Server broadcasts keystrokes with timestamps
- [x] Client fetches all code snippets on connection
- [x] Client generates 3-5 random characters per keystroke trigger
- [x] Each client maintains independent position in code
- [x] Code loops through all snippets automatically
- [x] Latency calculation and display with color coding
- [x] Typing interface sends trigger-only events
- [x] New clients start with empty screen
- [x] Clear button resets code and position

### 2. Bug Fixes (V1)
- [x] **Text visibility:** Changed input text from transparent to green (`color: #0f0`)
- [x] **Keystroke events:** Removed unused `data.content` handling, simplified logging
- [x] **WebSocket port:** Removed unused `SOCKET_PORT` constant, clarified Socket.IO attached to Express on port 3000
- [x] **Error logging:** Added `connect_error` handler for debugging

### 3. CORS Fix
- [x] Installed `cors` package
- [x] Configured CORS middleware to allow requests from `http://localhost:5173` (Vite dev server)
- [x] Fixed cross-origin fetch requests for `/snippets` and `/snippet/:filename` endpoints

### 4. UI Enhancement
- [x] Made code display scrollable by setting `max-height: calc(100vh - 120px)`
- [x] Green scrollbar styling matches hacker theme

---

## Technology Stack

### Server (port 3000)
- **Express 4.18.2** - HTTP server and REST endpoints
- **Socket.IO 4.6.1** - WebSocket communication
- **cors 2.8.5** - Cross-origin resource sharing

### Client (port 5173 via Vite)
- **React 18.2.0** - UI framework
- **Socket.IO Client 4.6.1** - WebSocket client
- **Vite** - Build tool and dev server

---

## Running the Application

```bash
# Terminal 1 - Start Server
cd server
npm install
npm start

# Terminal 2 - Start Client
cd client
npm install
npm run dev
```

### Access Points
- **Typing Interface:** `http://localhost:3000/type`
- **Viewer:** `http://localhost:5173` (or URL shown by Vite)

---

## Key Features Summary

| Feature | Description |
|---------|-------------|
| Independent Generation | Each client fetches snippets and generates code independently |
| Position Tracking | Each client maintains its own position in the code stream |
| Code Looping | Automatically loops back to beginning when end is reached |
| Latency Display | Real-time ping with green/yellow/red color coding |
| Scrollable Display | Code area scrolls as content grows |
| Clear Function | Reset code display to empty and position to start |
| CORS Enabled | Cross-origin requests from Vite dev server allowed |

---

## File Structure

```
hackertyper/
├── server/
│   ├── server.js              # Express + Socket.IO server
│   ├── package.json           # Server dependencies
│   ├── public/
│   │   └── type.html          # Typing interface
│   └── code-snippets/         # Code snippet files (*.txt)
└── client/
    ├── src/
    │   ├── App.jsx            # Main React component
    │   ├── main.jsx           # React entry point
    │   ├── hooks/
    │   │   └── useWebSocket.js # WebSocket hook + code generation
    │   ├── components/
    │   │   └── CodeDisplay.jsx # Code and latency display
    │   └── styles/
    │       └── App.css        # Styling
    ├── package.json           # Client dependencies
    └── vite.config.js         # Vite configuration
```

---

## Known Behaviors

1. **Initial latency:** Shows `0ms` until first keystroke
2. **No persistence:** All state is in-memory, page refresh resets everything
3. **Independent viewers:** Each viewer shows different code segments (as designed)
4. **Single direction:** Latency is server→client time, not round-trip
5. **No authentication:** Anyone can connect and type

---

## End of V2
