# HackerTyper

A real-time multiplayer hacker typing simulator with latency monitoring. Type on the input interface and watch your keystrokes stream code to all connected viewers.

![Hacker Theme](https://img.shields.io/badge/theme-hacker-green) ![WebSocket](https://img.shields.io/badge/protocol-websocket-orange)

## Features

- 🎹 **Real-time Broadcasting** - Type on one device, stream to multiple viewers
- 📊 **Latency Monitoring** - Live ping chart with detailed history table
- 💾 **Data Export** - Export ping history to CSV
- 🎨 **Hacker Theme** - Matrix-style green-on-black UI
- 🔄 **Auto-reconnection** - Automatic WebSocket reconnection with retries
- 📝 **Code Streaming** - Displays code snippets that cycle on each keystroke

## Quick Start

### Prerequisites

- Node.js (v14+)
- npm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd evolved_hacker

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Running the Application

**Terminal 1 - Start Server:**
```bash
cd server
npm start
```
Server runs on `http://localhost:3000`

**Terminal 2 - Start Client:**
```bash
cd client
npm run dev
```
Client runs on `http://localhost:5173`

## Usage

### 1. Open Viewer (React App)
Navigate to `http://localhost:5173` in your browser. This is the viewer that will display streaming code.

### 2. Open Typing Interface
Navigate to `http://localhost:3000/type` in a separate browser or tab. Type in the textarea to broadcast keystrokes.

### 3. Watch the Magic
As you type on the typing interface, code will appear on all connected viewer clients in real-time.

### 4. Monitor Latency
- Switch to the **PING** tab to see latency history
- View the chart and detailed table
- Export ping data to CSV for analysis

### 5. Controls
- **CLEAR SCREEN** - Resets all viewers
- **Server URL** - Configure WebSocket server (saved to localStorage)

## Project Structure

```
evolved_hacker/
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── CodeDisplay.jsx    # Code streaming display
│   │   │   └── PingHistory.jsx    # Latency visualization
│   │   ├── hooks/
│   │   │   └── useWebSocket.js    # WebSocket connection hook
│   │   ├── styles/
│   │   │   └── App.css            # Hacker theme styles
│   │   ├── App.jsx                # Main app component
│   │   └── main.jsx               # Entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/                  # Node.js backend
│   ├── public/
│   │   └── type.html        # Typing interface
│   ├── code-snippets/
│   │   ├── hacking.txt      # Hacking-themed code
│   │   ├── javascript.txt   # JavaScript code
│   │   └── matrix.txt       # Matrix-style code
│   ├── server.js            # Express + Socket.io server
│   └── package.json
│
├── project.md               # Detailed architecture documentation
└── README.md                # This file
```

## API Endpoints

### Server (Port 3000)

- `GET /api/ping` - Health check
- `GET /type` - Typing interface HTML
- `GET /snippets` - List available code snippets
- `GET /snippet/:filename` - Fetch specific snippet content

### WebSocket Events

**Client to Server:**
- `keystroke` - Broadcast keystroke with timestamp
- `clear` - Clear all viewers

**Server to Client:**
- `keystroke` - Receive keystroke broadcast
- `clear` - Clear screen command

## Customization

### Adding Code Snippets

Add new `.txt` files to `server/code-snippets/`:
```bash
server/code-snippets/
├── python.txt
├── rust.txt
└── golang.txt
```

They will be automatically loaded on next viewer connection.

### Styling

Edit `client/src/styles/App.css` to customize:
- Colors (currently green on black)
- Fonts (Courier New monospace)
- Animations and transitions
- Layout and spacing

### Server Configuration

Edit `server/server.js`:
```javascript
const PORT = 3000;  // Change server port
```

## Development

### Build for Production

```bash
cd client
npm run build
```

Serve the `dist/` folder with your web server or configure Express to serve it.

### Available Scripts

**Server:**
- `npm start` - Start server
- `npm run dev` - Start server in dev mode

**Client:**
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Architecture

For detailed architecture documentation, including component diagrams, data flow, and technical specifications, see [project.md](./project.md).

## Troubleshooting

### Connection Issues
- Ensure server is running on port 3000
- Check browser console for WebSocket errors
- Verify CORS settings in server.js

### Code Not Appearing
- Check if snippets loaded (status bar shows connection)
- Try typing multiple keys
- Check server logs for keystroke events

### Latency Shows 0 or High Values
- Ensure timestamps are being sent correctly
- Check network latency between client and server
- Verify both client and server are on same network (if using different IPs)

## License

ISC

## Contributing

Contributions welcome! Please read the architecture documentation in `project.md` before making changes.
