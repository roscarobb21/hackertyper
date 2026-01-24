# Architecture Modification Tasks

## Overview
Modify the application so the client can switch between "hacker" and "typer" roles via a dropdown. The server will run headless and handle HTTP requests from typer clients while broadcasting to hacker clients via WebSocket.

## Client Side Changes

### 1. Add Role Dropdown (App.jsx)
**File:** `client/src/App.jsx`

- Add state: `role` ('hacker' or 'typer')
- Add dropdown in header-left section with options: "hacker", "typer"
- Dropdown must always be visible and changeable at any time
- Persist role choice in localStorage

### 2. Create Typer Component
**File:** `client/src/components/Typer.jsx` (NEW)

Create new component with:
- Textarea for typing input
- Clear button to reset all viewers
- Connection status indicator (Connected/Disconnected)
- Active typing indicator (blinks during input)
- Same hacker theme styling as current type.html
- Font: Courier New, monospace
- Green (#0f0) on black (#000) color scheme
- Green glowing effects and borders

### 3. Update useWebSocket Hook
**File:** `client/src/hooks/useWebSocket.js`

Add new functions:
- `emitKeystroke()` - Send keystroke via HTTP POST to `/type`
- `sendClear()` - Send clear command via HTTP POST to `/type/clear`

Return these new functions from the hook.

### 4. Conditional Rendering in App.jsx
**File:** `client/src/App.jsx`

- When `role === 'hacker'`: Show current CodeDisplay + PingHistory (no changes to existing behavior)
- When `role === 'typer'`: Show Typer component
- Both roles can be switched anytime via dropdown

## Server Side Changes

### 1. Add POST Endpoints
**File:** `server/server.js`

Add new HTTP endpoints:

**POST /type**
- Receives: `{ action: 'keystroke' }` (JSON body)
- Broadcasts: `io.emit('keystroke', { timestamp: Date.now() })` to all hacker clients
- Returns: `{ success: true }`

**POST /type/clear**
- Receives: Empty body
- Broadcasts: `io.emit('clear')` to all hacker clients
- Returns: `{ success: true }`

### 2. Add Typer Management
**File:** `server/server.js`

- Track active typer: `activeTyperId = null`
- Store reference to active socket connection
- On POST /type request:
  - Check if typer is already active
  - If active typer exists and requests are from different source, return 409 Conflict
  - If no active typer or same typer, process request normally
- On typer disconnect (timeout or explicit disconnect):
  - Clear `activeTyperId`
  - Allow new typer to connect

### 3. Remove GET /type Endpoint
**File:** `server/server.js`

- Remove the `app.get('/type', ...)` route
- Delete `server/public/type.html` file (no longer needed)

### 4. Keep Existing Endpoints
**File:** `server/server.js`

Keep these endpoints unchanged:
- `GET /api/ping` - Health check
- `GET /snippets` - List code snippet files
- `GET /snippet/:filename` - Fetch specific snippet content

### 5. Socket.io Events
**File:** `server/server.js`

Keep existing WebSocket events:
- `connection` - Log connection
- `disconnect` - Log disconnection
- `keystroke` - Received from typer via HTTP, broadcast to hackers
- `clear` - Received from typer via HTTP, broadcast to hackers

## Data Flow

```
Typer Client                 Server                  Hacker Clients
     │                         │                          │
     │─── POST /type ────────▶│                          │
     │    (keystroke)         │                          │
     │                         │─── socket.broadcast ────▶
     │                         │    (keystroke event)    │
     │                         │                          ├─► Display code
     │                         │                          │   (calculate latency)
     │                         │                          │
     │─── POST /type/clear ──▶│                          │
     │                         │─── socket.emit ─────────▶
     │                         │    (clear event)        │
     │                         │                          └─► Clear screen
```

## Implementation Order

1. **Server Side** (easier, client depends on this):
   - Add POST /type endpoint
   - Add POST /type/clear endpoint
   - Add typer management (single typer at a time)
   - Test with curl or Postman

2. **Client Side**:
   - Update useWebSocket.js with HTTP POST functions
   - Create Typer.jsx component
   - Update App.jsx with role dropdown and conditional rendering
   - Test role switching

3. **Cleanup**:
   - Remove GET /type endpoint from server
   - Delete server/public/type.html

## File Summary

### Files to Modify
- `client/src/App.jsx`
- `client/src/hooks/useWebSocket.js`
- `server/server.js`

### Files to Create
- `client/src/components/Typer.jsx`

### Files to Delete
- `server/public/type.html`

## Key Requirements

✓ Typer sends keystrokes via HTTP POST to `/type`  
✓ Server broadcasts via WebSocket to hacker clients  
✓ Single typer at a time (enforced by server)  
✓ Only hacker clients need code snippets  
✓ Dropdown always visible and changeable  
✓ Server runs headless (no typing interface served)  

## Implementation Status: COMPLETED ✓

All tasks have been successfully completed on 2026-01-24:

### Server Side Changes (COMPLETED)
- ✅ Added POST /type endpoint - Receives keystrokes via HTTP and broadcasts via WebSocket
- ✅ Added POST /type/clear endpoint - Receives clear command via HTTP and broadcasts via WebSocket
- ✅ Implemented single typer management - Tracks active typer by IP, returns 409 Conflict if different typer tries to send
- ✅ Added 60-second timeout mechanism to clear active typer after inactivity
- ✅ Removed GET /type endpoint
- ✅ Deleted server/public/type.html

### Client Side Changes (COMPLETED)
- ✅ Updated useWebSocket.js hook with:
  - `emitKeystroke()` - Sends HTTP POST to /type endpoint
  - `sendClear()` - Sends HTTP POST to /type/clear endpoint
  - Both functions return in hook exports
- ✅ Created new Typer.jsx component with:
  - Textarea for typing input with auto-focus
  - Clear button to reset all viewers
  - Connection status indicator (Connected/Disconnected)
  - Active typing indicator (blinks "TYPING..." during input)
  - Hacker theme styling (Courier New, green #0f0 on black #000, glowing effects)
- ✅ Updated App.jsx with:
  - Role state persisted in localStorage
  - Role dropdown in header-left section (hacker/typer options)
  - Conditional rendering based on role:
    - Hacker role: Shows CodeDisplay + PingHistory (existing behavior)
    - Typer role: Shows Typer component
  - Dropdown always visible and changeable at any time
- ✅ Added CSS styling for role dropdown and typer interface in App.css

### Architecture Modifications (COMPLETED)
- ✅ Server now runs headless - no typing interface served via GET /type
- ✅ Typer clients send keystrokes via HTTP POST to /type endpoint
- ✅ Server broadcasts keystrokes to all hacker clients via WebSocket
- ✅ Single typer enforcement prevents conflicts
- ✅ Role switching works seamlessly - users can switch between hacker and typer roles anytime