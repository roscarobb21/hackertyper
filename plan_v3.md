# HackerTyper V3 - Tab System & Ping History

## Overview
Add tabbed interface with CODE and PING views, move clear button to header, implement ping tracking with visualization.

---

## Changes

### Dependencies
```bash
cd client && npm install recharts
```

### client/src/hooks/useWebSocket.js
- Add `pingHistory` state: array of `{ timestamp, latency }`
- Update `keystroke` handler: push to `pingHistory` with formatted timestamp
- Update `resetCode`: clear both `code` and `pingHistory`
- Export `pingHistory`

### client/src/components/PingHistory.jsx (NEW)
**Chart:**
- Recharts LineChart showing latency (y) vs keystroke index (x)
- Color: green (<50ms), yellow (50-149ms), red (≥150ms)
- Responsive container, auto-scroll

**Table:**
- Columns: Timestamp, Latency (ms), Status
- Status badges: GOOD/OK/POOR with color
- Reverse chronological order
- Scrollable max-height

### client/src/App.jsx
- Add `activeTab` state (`'code'` | `'ping'`)
- **Header:**
  - Left: Title + tab buttons [CODE] [PING]
  - Right: Server URL input + CLEAR SCREEN button
- **Main:** Conditionally render CodeDisplay or PingHistory

### client/src/styles/App.css
**New:**
- `.tab-nav`, `.tab-btn`, `.tab-btn.active` styles
- `.header-left`, `.header-right` layout
- `.ping-history`, `.chart-container` styles
- `.ping-table`, `.ping-table-container`, table headers/cells
- `.status-badge.low/medium/high` colors
- Responsive breakpoints for mobile

**Remove:**
- Old `footer` styles

---

## Behavior

| Feature | Description |
|---------|-------------|
| Tabs | Switch between CODE and PING views |
| Clear Button | Upper right in header, clears code + ping history |
| Ping Storage | In-memory array, unlimited until clear |
| Persistence | No localStorage, resets on refresh |
| Instant Ping | Remains in CODE tab status bar |
| Ping Table | Timestamp + latency + status badge, newest first |

---

## Access

- **Server:** `http://localhost:3000` (Express + Socket.IO)
- **Client:** `http://localhost:5173` (Vite dev server)
- **Typing Interface:** `http://localhost:3000/type`
