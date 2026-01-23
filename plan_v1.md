# HackerTyper - V1 Fixed Implementation

## Architecture Overview

### Server (Express + Socket.IO on port 3000)
- Serves static files from `server/public/`
- Serves code snippets from `server/code-snippets/`
- WebSocket attached to Express server (same port 3000)
- Broadcasts keystroke triggers with timestamp to all clients

### Client (React + Vite, usually port 5173)
- Connects to WebSocket at `http://localhost:3000`
- Fetches all code snippets on connection
- Generates 3-5 random characters per keystroke trigger
- Maintains independent position in code (per client)
- Displays real-time latency with color coding

### Typing Interface (served at `/type`)
- Green text input (visible to user)
- Sends empty `{}` trigger on each keystroke
- Shows "● ACTIVE TYPING" indicator

---

## Bug Fixes Applied (V1)

### 0. CORS Fix
**File:** `server/server.js`, `server/package.json`
- Added `cors` dependency: `npm install cors`
- Imported cors middleware
- Added CORS configuration to allow requests from `http://localhost:5173` (Vite dev server)

### 1. Text Visibility Fix
**File:** `server/public/type.html:66`
- Changed `color: transparent` to `color: #0f0`
- User can now see what they're typing

### 2. Keystroke Event Cleanup
**File:** `server/server.js:44-50`
- Removed unused `data` parameter and `data.content` handling
- Now sends: `{ timestamp: Date.now() }` only
- Simplified console logging

### 3. WebSocket Port Configuration Fix
**File:** `server/server.js:17,62-65`
- Removed unused `SOCKET_PORT = 3001` constant
- Clarified that Socket.IO is attached to Express server on port 3000
- Client already connects to `http://localhost:3000`

### 4. Error Logging Enhancement
**File:** `client/src/hooks/useWebSocket.js`
- Added `connect_error` event handler for debugging

---

## WebSocket Flow

```
Typing Interface                Server                 Client (React)
     |                           |                        |
     | emit('keystroke', {})    |                        |
     |------------------------->|                        |
     |                           | broadcast('keystroke', {timestamp})
     |                           |----------------------->|
     |                           |                        | generateNextChars()
     |                           |                        | calculate latency
     |                           |                        | update UI
```

---

## Key Files

## Dependencies

### Server
```json
{
  "express": "^4.18.2",
  "socket.io": "^4.6.1",
  "cors": "^2.8.5"
}
```
- `server/server.js` - Main server, Socket.IO setup, snippet endpoints
- `server/public/type.html` - Typing interface
- `server/code-snippets/*.txt` - Code snippets

### Client Files
- `client/src/hooks/useWebSocket.js` - WebSocket hook, code generation logic
- `client/src/App.jsx` - Main app, passes state to components
- `client/src/components/CodeDisplay.jsx` - Displays code and latency
- `client/src/styles/App.css` - Styling, latency color coding

---

## Code Generation Logic

```javascript
generateNextChars() {
  charsToAdd = Math.floor(Math.random() * 3) + 3  // 3, 4, or 5 chars
  nextChunk = codeStream[position : position + charsToAdd]
  position += charsToAdd
  if (position >= codeStream.length) {
    position = 0  // Loop to beginning
  }
  return nextChunk
}
```

---

## Latency Display

- **Low (<50ms):** Green with glow
- **Medium (50-150ms):** Yellow with glow
- **High (>150ms):** Red with glow

Calculation: `client_arrival_time - server_timestamp`

---

## Running the Application

```bash
# Terminal 1 - Server
cd server
npm start

# Terminal 2 - Client
cd client
npm run dev
```

Access points:
- Typing Interface: `http://localhost:3000/type`
- Viewer: `http://localhost:5173` (or whatever Vite shows)

---



### Client
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "socket.io-client": "^4.6.1"
}
```

---

## Important Implementation Notes

1. **Independent Client State:** Each client fetches its own snippets and tracks its own position. No shared state between clients.

2. **Trigger-Only Events:** Keystrokes send empty objects `{}`. Code is generated client-side from pre-fetched snippets.

3. **WebSocket on Same Port:** Socket.IO is attached to Express server on port 3000. No separate WebSocket port needed.

4. **Latency One-Way:** Calculated as server→client time, not round-trip.

5. **No Persistence:** All state is in-memory. Page refresh resets everything.
