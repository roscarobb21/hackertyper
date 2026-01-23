# HackerTyper - Auto-Generating Code with Latency Display

## Project Overview
Transform the existing HackerTyper application from a simple keystroke broadcaster to a "real hackertyper" experience where random keystrokes generate code chunks. Add real-time packet latency (ping) display in milliseconds.

## Current State
- Server broadcasts actual keystrokes to all clients
- All clients see identical synchronized content
- No latency measurement
- No auto-generation of code

## Target State
- Random keystrokes trigger code generation on each client independently
- Each client maintains its own position in the code
- Latency displayed in milliseconds (ping) in right corner
- Code loops through all available snippets
- New clients start fresh (no shared state)

## Requirements (From User Feedback)

### 1. Client Synchronization
- **Independent tracking** - Each client tracks its own position in the code
- No shared state between clients

### 2. New Client Behavior
- **Fresh start** - New clients begin with empty screens
- No code history preservation

### 3. Typing Interface Behavior
- **Auto-generate code** - Hide typed content, only show generated code on viewer screens
- Any keystroke triggers code generation

### 4. Code Generation Mode
- **Loop all snippets** - Cycle through all available snippets automatically
- Append 3-5 random characters per keystroke

### 5. Latency Display
- **Show ping in milliseconds** - Display in right corner
- Server timestamp included in packet
- Client calculates arrival time difference

## Architecture

### Current Architecture
```
Typing Interface (type.html) → WebSocket → Server → Broadcast → All Clients
                           (actual keystrokes)                (same content)
```

### Target Architecture
```
Typing Interface (type.html) → WebSocket → Server → Broadcast → All Clients
                           (trigger only)                (independent generation)
                                                        (fetch own snippets)
                                                        (track own position)
                                                        (display latency)
```

## Implementation Plan

### 1. Server Changes (`server/server.js`)

**Changes Required:**
- Add timestamp to keystroke broadcasts
- Keep existing `/snippets` and `/snippet/:filename` endpoints

**Code Changes:**
```javascript
socket.on('keystroke', (data) => {
  console.log('Keystroke received:', data);
  socket.broadcast.emit('keystroke', {
    content: data.content,
    timestamp: Date.now()  // Server timestamp for latency calculation
  });
});
```

### 2. Typing Interface (`server/public/type.html`)

**Changes Required:**
- Hide typed content visually
- Send trigger-only events (no actual content)
- Add visual typing feedback

**UI Changes:**
- Make textarea content invisible: `color: transparent;`
- Change keystroke handler to send empty trigger: `socket.emit('keystroke', {})`
- Add typing indicator (blinking cursor or "ACTIVE" status)
- Keep snippet loading functionality

### 3. Client - WebSocket Hook (`client/src/hooks/useWebSocket.js`)

**Major Overhaul:**

**New State Variables:**
```javascript
const [latency, setLatency] = useState(0);
const [codeStream, setCodeStream] = useState('');
const [position, setPosition] = useState(0);
const [snippetsLoaded, setSnippetsLoaded] = useState(false);
```

**New Functions:**
- `fetchSnippets()` - Get all snippets from server
- `mergeSnippets()` - Combine all snippets into single stream
- `generateNextChars()` - Get 3-5 random characters from current position
- `resetPosition()` - Handle looping when code ends

**Event Handlers:**
- On connect: Fetch all snippets
- On keystroke:
  - Calculate latency: `Date.now() - data.timestamp`
  - Update latency state
  - Generate next chunk of code
  - Update position
  - Loop if at end
  - Append to displayed code

### 4. Client - App Component (`client/src/App.jsx`)

**Changes Required:**
- Pass `latency` from hook to `CodeDisplay`
- Handle loading state while snippets are being fetched
- Optionally add snippet selection UI

### 5. Client - Code Display Component (`client/src/components/CodeDisplay.jsx`)

**Changes Required:**
- Add `latency` prop
- Add latency indicator in top-right corner
- Implement color coding based on latency value

**UI Component:**
```jsx
<div className="latency-indicator">
  Ping: <span className={`latency-value ${getLatencyClass(latency)}`}>
    {latency}ms
  </span>
</div>
```

**Latency Color Coding:**
- Green (< 50ms): `.latency-value.low`
- Yellow (50-150ms): `.latency-value.medium`
- Red (> 150ms): `.latency-value.high`

### 6. Client - CSS Styling (`client/src/styles/App.css`)

**Add New Styles:**
```css
.latency-indicator {
  position: absolute;
  top: 10px;
  right: 10px;
  font-size: 0.85rem;
  padding: 5px 10px;
  background: rgba(0, 0, 0, 0.8);
  border: 1px solid #0f0;
  border-radius: 4px;
}

.latency-value.low { color: #0f0; }
.latency-value.medium { color: #ff0; }
.latency-value.high { color: #f00; }
```

## Technical Details

### Latency Calculation
- **Method**: `client_arrival_time - server_timestamp`
- **Unit**: Milliseconds
- **Precision**: Date.now() (ms precision, sufficient for this use case)
- **Update frequency**: On every keystroke

### Code Generation Logic
- **Fetch**: Get all `.txt` files from `/snippets` endpoint
- **Merge**: Concatenate all snippet files into one long string
- **Track**: Maintain current index position in code stream
- **Generate**: On each keystroke, append `Math.floor(Math.random() * 3) + 3` characters (3-5)
- **Loop**: When position reaches end, reset to 0 and continue

### Character Generation Per Keystroke
```javascript
function generateNextChars() {
  const charsToAdd = Math.floor(Math.random() * 3) + 3; // 3-5 chars
  const nextChunk = codeStream.substring(position, position + charsToAdd);
  setPosition(position + charsToAdd);
  return nextChunk;
}
```

## File Changes Summary

### Files to Modify
1. `server/server.js` - Add timestamp to broadcasts
2. `server/public/type.html` - Hide content, send triggers only
3. `client/src/hooks/useWebSocket.js` - Complete overhaul for code gen
4. `client/src/App.jsx` - Pass latency to display
5. `client/src/components/CodeDisplay.jsx` - Add latency indicator
6. `client/src/styles/App.css` - Add latency styles

### Files to Keep Unchanged
- `server/package.json` - Dependencies are sufficient
- `client/package.json` - Dependencies are sufficient
- `client/vite.config.js` - Configuration is fine
- `client/index.html` - No changes needed
- `client/src/main.jsx` - No changes needed
- All snippet files in `server/code-snippets/`

## Testing Checklist

- [ ] Single client generates code correctly
- [ ] Latency displays accurately (compare with network tools)
- [ ] Multiple clients generate code independently
- [ ] Each client maintains its own position
- [ ] Code loops through all snippets automatically
- [ ] New clients start with empty screen
- [ ] Latency color coding works correctly
- [ ] Snippet loading still works in typing interface
- [ ] Clear button works and resets both code and position

## Future Enhancements (Optional)

1. **Configurable generation speed** - Adjust characters per keystroke
2. **Latency averaging** - Show average of last N pings instead of raw
3. **Latency history graph** - Visual graph of ping over time
4. **Snippet selection** - Allow users to start with specific snippet
5. **Typing statistics** - Track WPM, total characters typed
6. **Sound effects** - Add keyboard sounds for immersion
7. **Theme switching** - Add more hacker themes (Matrix, Cyberpunk, etc.)

## Notes

- **Server timestamp approach**: Simple and effective for local network usage
- **Client-side generation**: No shared state means simpler architecture and faster performance
- **Independent tracking**: Each viewer can be at different points in the code (might confuse audience, but matches user requirements)
- **Looping**: Automatic looping ensures continuous code generation without manual intervention
- **Fresh starts**: New clients won't see "spoilers" from previous typing sessions

## Timeline Estimation

- **Phase 1**: Server timestamp and typing interface updates (15 min)
- **Phase 2**: WebSocket hook overhaul with code generation (45 min)
- **Phase 3**: App component and display updates (20 min)
- **Phase 4**: CSS styling and latency indicator (15 min)
- **Phase 5**: Testing and debugging (30 min)

**Total Estimated Time**: ~2 hours
