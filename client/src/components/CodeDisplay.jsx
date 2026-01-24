import React from 'react'

const CodeDisplay = ({ code, connected, latency, snippetsLoaded, roomId, roomStatus }) => {
  const codeRef = React.useRef(null)
  const [dots, setDots] = React.useState('')

  const getLatencyClass = (latency) => {
    if (latency < 50) return 'low'
    if (latency < 150) return 'medium'
    return 'high'
  }

  React.useEffect(() => {
    if (codeRef.current) {
      codeRef.current.scrollTop = codeRef.current.scrollHeight
    }
  }, [code])

  React.useEffect(() => {
    const patterns = ['', '.', '..', '...', '', '.', '..', '...']
    let index = 0

    const interval = setInterval(() => {
      index = (index + 1) % patterns.length
      setDots(patterns[index])
    }, 500)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="code-container">
      <div className="status-bar">
        <span className={`status ${connected ? 'connected' : 'disconnected'}`}>
          {connected ? '● CONNECTED' : '○ DISCONNECTED'}
        </span>
        {roomId && (
          <div className="room-status">
            Room: <span className={roomStatus === 'joined' ? 'joined' : roomStatus === 'error' ? 'error' : 'waiting'}>
              {roomId} ({roomStatus === 'joined' ? '✓' : roomStatus === 'error' ? '✗' : '○'})
            </span>
          </div>
        )}
        <div className="latency-indicator">
          Ping: <span className={`latency-value ${getLatencyClass(latency)}`}>
            {latency}ms
          </span>
        </div>
      </div>
      <div className="code-display" ref={codeRef}>
        <pre><code>{code || <span className="placeholder">Waiting for input{dots}</span>}</code></pre>
      </div>
    </div>
  )
}

export default CodeDisplay
