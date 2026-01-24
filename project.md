# HackerTyper Project Architecture

## Overview

HackerTyper is a real-time multiplayer typing simulator that broadcasts keystrokes from a typing interface to multiple connected viewer clients. The application features a hacker-themed UI with green-on-black aesthetics, real-time latency monitoring, and code streaming functionality.

## Technology Stack

### Frontend (Client)
- **React 18.2.0** - UI framework
- **Vite 4.3.9** - Build tool and dev server
- **Socket.io-client 4.6.1** - WebSocket client for real-time communication
- **Recharts 3.7.0** - Data visualization for latency charts

### Backend (Server)
- **Node.js** - Runtime environment
- **Express 4.18.2** - HTTP server framework
- **Socket.io 4.6.1** - WebSocket server for real-time events
- **CORS 2.8.6** - Cross-origin resource sharing

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Server (Port 3000)                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Express HTTP Server                         │   │
│  │  - GET /api/ping           - Health check               │   │
│  │  - GET /type               - Typing interface HTML      │   │
│  │  - GET /snippets           - List code snippet files    │   │
│  │  - GET /snippet/:filename  - Fetch specific snippet     │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Socket.io WebSocket Server                  │   │
│  │  - Events: connect, disconnect, keystroke, clear         │   │
│  │  - Broadcasts keystrokes with timestamp to all clients   │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                            ▲
                            │ WebSocket + HTTP
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
┌───────┴────────┐  ┌────────┴────────┐  ┌──────┴──────┐
│  Viewer 1      │  │  Viewer 2      │  │  Viewer N   │
│  (React App)   │  │  (React App)   │  │  (React App)│
│  Port: 5173    │  │  Port: 5173    │  │  Port: 5173 │
└────────────────┘  └────────────────┘  └─────────────┘
        ▲
        │
┌───────┴────────┐
│  Typing        │
│  Interface     │
│  (/type page)  │
│  Port: 3000    │
└────────────────┘
```

## Component Architecture

### Frontend Components

#### App Component (`client/src/App.jsx`)
**Purpose**: Main application container

**State**:
- `serverUrl` - WebSocket server URL (persisted in localStorage)
- `activeTab` - Current active view ('code' or 'ping')

**Props Passed to Children**:
- CodeDisplay: `code`, `connected`, `latency`, `snippetsLoaded`
- PingHistory: `pingHistory`

**Responsibilities**:
- Manages server URL configuration
- Handles tab navigation between Code and Ping views
- Provides resetCode function to clear screen

---

#### CodeDisplay Component (`client/src/components/CodeDisplay.jsx`)
**Purpose**: Displays streaming code and connection status

**Props**:
- `code` - Accumulated code string to display
- `connected` - Boolean connection status
- `latency` - Current latency in milliseconds
- `snippetsLoaded` - Boolean indicating if code snippets loaded

**Features**:
- Auto-scroll to bottom of code display
- Animated dots placeholder when waiting for input
- Connection status indicator (connected/disconnected)
- Latency indicator with color coding:
  - Green (< 50ms)
  - Yellow (50-149ms)
  - Red (≥ 150ms)

---

#### PingHistory Component (`client/src/components/PingHistory.jsx`)
**Purpose**: Visualizes latency history with charts and tables

**Props**:
- `pingHistory` - Array of {timestamp, latency} objects

**Features**:
- Recharts LineChart visualization
- Color-coded latency points
- Export to CSV functionality
- Detailed table with timestamps and status badges
- Sticky table header for scrolling

**Latency Classification**:
- GOOD: < 50ms (green)
- OK: 50-149ms (yellow)
- POOR: ≥ 150ms (red)

---

#### useWebSocket Hook (`client/src/hooks/useWebSocket.js`)
**Purpose**: Manages WebSocket connection and data flow

**Parameters**:
- `serverUrl` - WebSocket server URL

**Returns**:
- `connected` - Connection status
- `code` - Accumulated code string
- `latency` - Current latency
- `snippetsLoaded` - Snippet loading status
- `pingHistory` - Array of latency measurements
- `resetCode` - Function to reset code display

**Internal State**:
- `codeStreamRef` - Combined string of all loaded snippets
- `positionRef` - Current position in code stream

**Key Functions**:
- `fetchSnippets()` - Fetches all .txt files from /snippets endpoint
- `generateNextChars()` - Returns 3-5 random characters from code stream
- `resetCode()` - Clears code and resets position

**WebSocket Events**:
- `connect` - Sets connected status, fetches snippets
- `disconnect` - Sets connected to false
- `keystroke` - Calculates latency, appends code chunks
- `clear` - Resets code display

**Lifecycle**:
- Auto-reconnection with 5 attempts, 1s delay
- Cleanup on unmount

---

### Backend Architecture

#### Server (`server/server.js`)
**Purpose**: HTTP server and WebSocket event broadcaster

**Express Routes**:

1. **GET /api/ping**
   - Returns: `{ msg: 'pong', from: <client_ip> }`
   - Purpose: Health check endpoint

2. **GET /type**
   - Returns: `type.html` (typing interface)
   - Purpose: Serves typing interface HTML

3. **GET /snippets**
   - Returns: Array of .txt filenames in code-snippets directory
   - Purpose: List available code snippets

4. **GET /snippet/:filename**
   - Returns: Raw text content of requested snippet
   - Purpose: Fetch individual snippet content
   - Error: 404 if file not found

**Socket.io Events**:

1. **connection**
   - Logs client ID
   - Sets up event listeners

2. **keystroke (received)**
   - Broadcasts to all other clients: `{ timestamp: <ms> }`
   - Excludes sender to prevent duplicate code

3. **clear (received)**
   - Broadcasts to all connected clients

4. **disconnect**
   - Logs client disconnection

**Middleware**:
- CORS enabled for localhost:5173 and localhost:3000
- JSON body parsing
- Static file serving from /public

---

### Typing Interface (`server/public/type.html`)
**Purpose**: User input interface for broadcasting keystrokes

**Features**:
- Textarea for typing input
- Clear button to reset all viewers
- Connection status indicator
- Typing activity indicator (blinks during input)

**Events**:
- `input` - Emits 'keystroke' event to server
- `keydown` - Emits 'keystroke' for single-character keys
- Clear button click - Emits 'clear' event

**Styling**:
- Matching hacker theme (green on black)
- Blinking cursor animation
- Active typing indicator

---

## Data Flow

### 1. Initial Setup
```
Client (React)        Server              Code Snippets
     │                    │                      │
     ├── WebSocket Connect ──▶                     │
     │                    │                      │
     ├─── GET /snippets ─────▶                    │
     │                    │                      │
     │                    ├─── list .txt files ───▶
     │                    │◀──────────────────────│
     │◀───────────────────│                      │
     │                    │                      │
     ├─── GET /snippet/1 ──▶                     │
     │                    ├─── fetch content ─────▶
     │                    │◀──────────────────────│
     │◀───────────────────│                      │
     │                    │                      │
     └─── (repeat for all snippets)              │
```

### 2. Typing Flow
```
Typing Interface      Server           All Viewers
     │                  │                  │
     ├─── keystroke ────▶                  │
     │                  │                  │
     │◀─────────────────┤                  │
     │                  │                  │
     │                  ├─── broadcast ────▶
     │                  │                  ├─► Calculate latency
     │                  │                  │   (now - timestamp)
     │                  │                  │
     │                  │                  ├─► Generate code chunk
     │                  │                  │   (3-5 chars)
     │                  │                  │
     │                  │                  └─► Append to display
```

### 3. Clear Flow
```
Any Client           Server           All Clients
     │                  │                  │
     ├─── clear ────────▶                  │
     │                  │                  │
     │                  ├─── broadcast ────▶
     │                  │                  │
     │                  │                  └─► Reset code display
```

## Code Snippets System

### Location: `server/code-snippets/`

### Available Snippets:
1. **hacking.txt** - Hacking-themed code
2. **javascript.txt** - JavaScript code examples
3. **matrix.txt** - Matrix-style code

### Loading Process:
1. Client requests snippet list via `/snippets`
2. Server returns array of .txt filenames
3. Client fetches each snippet via `/snippet/:filename`
4. All snippets concatenated into single code stream
5. Position tracker cycles through code stream on each keystroke
6. When end reached, position resets to 0 (infinite loop)

### Code Chunk Generation:
```javascript
charsToAdd = Math.floor(Math.random() * 3) + 3  // 3-5 characters
nextChunk = codeStream.substring(position, position + charsToAdd)
position += charsToAdd
if (position >= length) position = 0  // Loop back
```

## Latency Measurement

### Calculation:
- Server sends `timestamp` with keystroke event
- Client calculates: `latency = Date.now() - timestamp`

### Storage:
- Each keystroke creates entry: `{ timestamp, latency }`
- Stored in `pingHistory` array
- No limit on history size

### Visualization:
- Line chart: Shows latency trend over keystroke count
- Table: Shows detailed log with timestamps and status
- Color coding: Green (<50ms), Yellow (50-149ms), Red (≥150ms)

## State Management

### Client-Side State:

**App.jsx:**
- serverUrl (localStorage persisted)
- activeTab

**useWebSocket Hook:**
- connected
- code
- latency
- snippetsLoaded
- pingHistory
- codeStreamRef (internal)
- positionRef (internal)

**CodeDisplay:**
- dots (animation state)

### Server-Side State:
- No persistent state
- Pure event broadcasting
- Stateless design

## Network Communication

### WebSocket Protocol:
- Transports: WebSocket, polling (fallback)
- Reconnection: 5 attempts, 1s delay
- CORS: Enabled for localhost origins
- Port: 3000 (server), 5173 (dev client)

### HTTP Protocol:
- Express server on port 3000
- CORS enabled
- JSON and HTML responses

## Error Handling

### Client:
- Socket connection errors logged to console
- Fetch errors logged when loading snippets
- UI shows disconnected status on errors
- Auto-reconnection attempts

### Server:
- 404 for missing snippet files
- CORS errors prevented by proper configuration
- Connection/disconnection logging

## Performance Considerations

### Optimizations:
- Ref-based position tracking (avoid re-renders)
- WebSocket over HTTP polling (lower latency)
- Batch code chunks (3-5 chars per keystroke)
- Sticky table headers (efficient scrolling)

### Potential Bottlenecks:
- Unlimited pingHistory array (could grow indefinitely)
- Large code snippet files (memory usage)
- Many connected clients (broadcast scaling)

## Security Considerations

### Current State:
- CORS restricted to localhost
- No authentication
- No rate limiting
- Public typing interface accessible

### Recommendations:
- Add authentication for typing interface
- Implement rate limiting on keystrokes
- Add API key or token for server access
- Restrict origins to specific domains in production
- Sanitize snippet file names

## Deployment Notes

### Environment Variables Needed:
- `VITE_SERVER_URL` (optional, overrides default localhost:3000)
- Server port (currently hardcoded to 3000)

### Production Considerations:
- Use production build of React app (`npm run build`)
- Serve static files via Express or CDN
- Use process manager (PM2, systemd) for server
- Configure firewall rules
- Set up HTTPS/WSS
- Configure reverse proxy (nginx, Apache)

## Future Enhancement Ideas

1. **Features**
   - Multiple code snippet categories
   - Typing speed measurement
   - User identification/nicknames
   - Room-based broadcasting
   - Code syntax highlighting

2. **Monitoring**
   - Max history size limit for pingHistory
   - Average/min/max latency stats
   - Connection quality indicator

3. **Performance**
   - Virtual scrolling for large ping tables
   - Debounced keystroke sending
   - Code snippet lazy loading

4. **Security**
   - JWT authentication
   - Rate limiting
   - Input validation
   - HTTPS enforcement

5. **UX**
   - Dark/light theme toggle
   - Responsive design improvements
   - Keyboard shortcuts
   - Sound effects
