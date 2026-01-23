# HackerTyper V4 - Complete Overview

## Project Description
Real-time keystroke broadcasting system where typing on `/type` interface triggers auto-generated code display on connected viewer clients with hacker-themed matrix green UI, real-time latency tracking, and ping history analysis with CSV export.

---

## Technology Stack

**Server (port 3000)**
- Express 4.18.2 - HTTP server
- Socket.IO 4.6.1 - WebSocket communication
- cors 2.8.6 - Cross-origin requests

**Client (port 5173 via Vite)**
- React 18.2.0 - UI framework
- Socket.IO Client 4.6.1 - WebSocket client
- Recharts 3.7.0 - Data visualization
- Vite - Build tool

---

## Architecture Flow

```
Typing Interface (/type) → WebSocket → Server → Broadcast → Viewer Clients
                          triggers                          code gen + latency
                                                            CSV export
```

---

## Version History & Changes

### V1 - Initial Implementation
- Server broadcasts keystrokes with timestamps
- Client fetches code snippets, generates 3-5 random chars per keystroke
- Independent position tracking per viewer
- Latency display with color coding (green/yellow/red)
- CORS configuration added
- Text visibility fix (transparent → green)
- WebSocket port cleanup
- `connect_error` handler added

### V2 - Documentation
- Complete scope and architecture documented
- File structure finalized
- All V1 features verified

### V3 - Tab System & Ping History (from plan_v3.md)
- Tabbed interface: CODE and PING views
- Clear button moved to header (upper right)
- Ping history tracking with LineChart visualization (Recharts)
- Ping table with status badges (GOOD/OK/POOR)
- Reverse chronological order (newest first)

### V3+ - Server Cleanup & CSV Export
- Removed snippet dropdown and load button from `server/public/type.html`
- Removed `/snippets` and `/snippet/:filename` API endpoints from `server/server.js`
- Changed timestamp storage from `localeTimeString()` to `Date.now()` (epoch ms)
- Added CSV export functionality in Ping tab
- Export format: `timestamp,latency` header + data rows
- Timestamp format in CSV: ISO 8601 (e.g., `2026-01-22T10:30:45.123Z`)
- Filename: `ping-history-{epoch}.csv`
- Export button centered above chart, disabled when no data
- Timestamp display in table: locale time format (e.g., "10:30:45 AM")

### V4 - Bug Fix & Placeholder Animation
- Restored `/snippets` endpoint to `server/server.js` (lines 30-34)
- Restored `/snippet/:filename` endpoint to `server/server.js` (lines 36-43)
- Added animated placeholder to CodeDisplay: "Waiting for input. .. ... . .. ..."
  - Pattern cycles: `['', '.', '..', '...', '', '.', '..', '...']`
  - Interval: 500ms
  - Uses React state and `useEffect` for animation

---

## Current File Structure

```
hackertyper/
├── server/
│   ├── server.js              # Express + Socket.IO (includes snippet endpoints)
│   ├── package.json
│   ├── public/
│   │   └── type.html          # Typing interface (Clear button only)
│   └── code-snippets/
│       ├── matrix.txt         # Matrix-themed C code (73 lines)
│       ├── hacking.txt        # Bash penetration testing (86 lines)
│       └── javascript.txt     # Node.js WebSocket encryption (106 lines)
└── client/
    ├── src/
    │   ├── App.jsx            # Tabbed interface (CODE/PING), header layout
    │   ├── hooks/
    │   │   └── useWebSocket.js # WebSocket, code gen, pingHistory (epoch timestamps)
    │   ├── components/
    │   │   ├── CodeDisplay.jsx # Code viewer + instant ping + animated placeholder
    │   │   └── PingHistory.jsx # LineChart + table + CSV export
    │   └── styles/
    │       └── App.css        # All styling including export button
    └── package.json           # Includes recharts@3.7.0
```

---

## All Tasks Performed

### V3 Implementation Tasks
1. Installed `recharts` dependency in client
2. Added `pingHistory` state to `useWebSocket.js` (array of `{ timestamp, latency }`)
3. Updated `keystroke` handler to push to `pingHistory`
4. Updated `resetCode` to clear both `code` and `pingHistory`
5. Created `PingHistory.jsx` component with LineChart and table
6. Added tab navigation to `App.jsx` (CODE/PING tabs)
7. Moved clear button to header (upper right)
8. Added CSS styles for tabs, chart, table, status badges

### V3+ Implementation Tasks
1. Removed snippet dropdown `<select>` from `server/public/type.html`
2. Removed load button from `server/public/type.html`
3. Removed `snippetSelect` and `loadButton` variables from `type.html` JavaScript
4. Removed `loadSnippets()` function from `type.html` JavaScript
5. Removed load button event listener from `type.html` JavaScript
6. Removed `/snippets` endpoint from `server/server.js`
7. Removed `/snippet/:filename` endpoint from `server/server.js`
8. Changed timestamp in `useWebSocket.js` from `new Date().toLocaleTimeString()` to `Date.now()`
9. Added `exportToCSV()` function to `PingHistory.jsx`
10. Added Export CSV button to `PingHistory.jsx` (centered above chart)
11. Updated table timestamp display to `new Date(entry.timestamp).toLocaleTimeString()`
12. Added CSS styles for `.export-section`, `.export-btn`, `.export-btn:hover`, `.export-btn:disabled`

### V4 Bug Fix Tasks
1. Restored `/snippets` endpoint to `server/server.js` (lines 30-34)
2. Restored `/snippet/:filename` endpoint to `server/server.js` (lines 36-43)
3. Added `dots` state to `CodeDisplay.jsx`
4. Added `useEffect` for animated dots in `CodeDisplay.jsx` (500ms interval, pattern: `['', '.', '..', '...', '', '.', '..', '...']`)
5. Updated placeholder to show: `Waiting for input{dots}`

---

## Access Points

- **Server/Typing Interface:** `http://localhost:3000/type`
- **Client Viewer:** `http://localhost:5173`
- **Server WebSocket:** Attached to Express on port 3000

---

## Key Features

| Feature | Status | Description |
|---------|--------|-------------|
| Keystroke Broadcasting | ✅ Complete | Triggers from `/type`, broadcast to all viewers |
| Code Generation | ✅ Complete | 3-5 random chars per keystroke, loops through snippets |
| Latency Display | ✅ Complete | Instant ping in CODE tab, color-coded |
| Ping History Chart | ✅ Complete | LineChart with latency vs keystroke index |
| Ping History Table | ✅ Complete | Timestamp, latency, status badges, newest first |
| CSV Export | ✅ Complete | ISO 8601 timestamps, header row, filename with epoch |
| Tabbed Interface | ✅ Complete | CODE and PING views in header |
| Clear Button | ✅ Complete | Header placement, clears code + ping history |
| Animated Placeholder | ✅ Complete | Dots cycle: `. .. ... . .. ...` every 500ms |
| Snippet Loading | ✅ Complete | Server endpoints restored, client fetches on connect |

---

## Behavior Notes

- **Ping Storage:** In-memory array, unlimited until clear, no localStorage
- **Persistence:** Resets on page refresh
- **Independent Viewers:** Each client tracks its own position
- **Timestamp Storage:** Epoch (ms) for export compatibility
- **Timestamp Display:** Locale time in table, ISO 8601 in CSV
- **Server Typing Interface:** Only Clear button, no snippet selection
- **Placeholder Animation:** Cycles through pattern every 500ms when no code

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/type` | Serves typing interface HTML |
| GET | `/snippets` | Returns list of snippet filenames |
| GET | `/snippet/:filename` | Returns content of specific snippet file |

---

## WebSocket Events

| Event | Direction | Payload |
|-------|-----------|---------|
| `keystroke` | Client → Server | `{}` (empty trigger) |
| `keystroke` | Server → Clients | `{ timestamp: number }` |
| `clear` | Client → Server | - |
| `clear` | Server → All | - |
| `connect` | - | - |
| `disconnect` | - | - |
| `connect_error` | - | Error object |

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
- **Calculation:** `client_arrival_time - server_timestamp`

---

## CSV Export Details

- **Header Row:** `timestamp,latency`
- **Timestamp Format:** ISO 8601 (e.g., `2026-01-22T10:30:45.123Z`)
- **Filename:** `ping-history-{epoch}.csv`
- **Content Type:** `text/csv;charset=utf-8;`
- **Button Location:** Centered above chart in Ping tab
- **Disabled State:** When `pingHistory.length === 0`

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

---

## Dependencies

**Server (package.json):**
```json
{
  "express": "^4.18.2",
  "socket.io": "^4.6.1",
  "cors": "^2.8.6"
}
```

**Client (package.json):**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "socket.io-client": "^4.6.1",
  "recharts": "^3.7.0"
}
```

---

## Known Behaviors

1. Initial latency shows `0ms` until first keystroke
2. No persistence - page refresh resets everything
3. Independent viewers - each shows different code segments (by design)
4. Latency is server→client time, not round-trip
5. No authentication - anyone can connect and type
