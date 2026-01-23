# HackerTyper

A real-time code typing application where keystrokes captured on one PC are displayed on another. Perfect for presentations, demos, or just for fun!

## Features

- Real-time keystroke broadcasting via WebSockets
- Browser-based input interface (no keyboard hooks required)
- Multiple viewing clients can connect simultaneously
- Pre-defined code snippets (Matrix, Hacking, JavaScript)
- Hacker-themed UI with matrix green aesthetics
- Auto-reconnect on disconnection

## Architecture

- **Server**: Node.js with Express + Socket.io
- **Client**: React with Vite
- **Communication**: WebSocket (Socket.io)

## Project Structure

```
hackertyper/
├── server/
│   ├── server.js              # Express + Socket.io server
│   ├── package.json
│   ├── public/
│   │   └── type.html          # Typing interface
│   └── code-snippets/
│       ├── matrix.txt
│       ├── hacking.txt
│       └── javascript.txt
└── client/
    ├── src/
    │   ├── App.jsx
    │   ├── components/CodeDisplay.jsx
    │   ├── hooks/useWebSocket.js
    │   └── styles/App.css
    ├── package.json
    └── index.html
```

## Setup Instructions

### Server Setup (PC A)

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

The server will start on:
- HTTP: `http://localhost:3000`
- WebSocket: Port 3001

4. Open the typing interface in your browser:
```
http://localhost:3000/type
```

### Client Setup (PC B)

1. Navigate to the client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The client will start on `http://localhost:5173`

4. Open the client in your browser and enter the server URL (default: `http://localhost:3000`)

## Usage

1. **Start the server** on PC A and open `/type` in the browser
2. **Start the client** on PC B
3. **Select a code snippet** from the dropdown on the typing interface, or type freely
4. **Type** in the textarea on PC A - the code will appear in real-time on PC B
5. Multiple clients can connect to the same server

## Code Snippets

The application includes three pre-defined code snippets:

- **Matrix**: C-style code with Matrix references
- **Hacking**: Bash script with penetration testing commands
- **JavaScript**: Node.js code with WebSocket examples

You can add more snippets by placing `.txt` files in `server/code-snippets/`

## Troubleshooting

### Connection Issues

- Ensure both PCs are on the same network
- Check firewall settings on the server PC
- Verify the server URL in the client matches the server's IP address

### Using Across Different Networks

1. Find the server PC's IP address:
```bash
ipconfig  # Windows
ip addr   # Linux/Mac
```

2. Update the server URL in the client to use the server's IP:
```
http://SERVER_IP:3000
```

3. Ensure port forwarding is configured if necessary

## License

ISC

## Disclaimer

This application is for educational and entertainment purposes only. Always respect computer security laws and only use authorized systems for testing.
