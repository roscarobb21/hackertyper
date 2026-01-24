# HackerTyper - Quick Start Guide

A real-time multiplayer hacker typing simulator with latency monitoring.

## Prerequisites

- **Node.js** (v14 or higher)
- **npm** (comes with Node.js)
- Optional: Docker and Docker Compose for containerized deployment

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd evolved_hacker
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install client dependencies**
   ```bash
   cd ../client
   npm install
   ```

## Running the Application

### Option 1: Local Development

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

### Option 2: Docker Deployment

**Using provided compose files:**
```bash
docker-compose -f docker-compose.ue-proxy.yaml up -d
docker-compose -f server/docker-compose.hackertyper.yaml up -d
```

**Or build and run manually:**
```bash
cd server
docker build -t hackertyper-server .
docker run -p 3000:3000 hackertyper-server
```

## Usage

### Hacker Role (Viewer)

1. Open `http://localhost:5173` in your browser
2. Select **Hacker** role (default)
3. Set server URL: `http://localhost:3000`
4. Connect and wait for input
5. Switch to **PING** tab to view latency metrics
6. Export ping history to CSV for analysis

### Typer Role (Input)

1. Open `http://localhost:5173` in your browser
2. Select **Typer** role from dropdown
3. Type in the textarea to broadcast keystrokes
4. All connected hacker clients will see streaming code
5. Use **CLEAR SCREEN** to reset all viewers

### Features

- **Real-time Broadcasting**: Type on one device, stream to multiple viewers
- **Latency Monitoring**: Live ping chart with detailed history table
- **Data Export**: Export ping history to CSV
- **Hacker Theme**: Matrix-style green-on-black UI
- **Auto-reconnection**: Automatic WebSocket reconnection with retries
- **Multiple Code Snippets**: Cycles through hacking.txt, javascript.txt, matrix.txt

## Configuration

- **Server URL**: Configure in the UI (saved to localStorage)
- **Role Selection**: Switch between Hacker and Typer roles
- **Code Snippets**: Add new `.txt` files to `server/code-snippets/`

## Troubleshooting

### Connection Issues
- Ensure server is running on port 3000
- Check browser console for WebSocket errors
- Verify server URL is correct

### Code Not Appearing
- Check snippets loaded (status bar shows connection)
- Try typing multiple keys
- Check server logs for keystroke events

### Latency Shows 0 or High Values
- Ensure timestamps are being sent correctly
- Check network latency between client and server
- Verify both client and server are on same network

## Available Scripts

**Server:**
- `npm start` - Start server
- `npm run dev` - Start server in dev mode

**Client:**
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Ports

- **Server**: 3000 (HTTP + WebSocket)
- **Client**: 5173 (Vite dev server)
- **HAProxy**: 3000 (proxies to backend)
