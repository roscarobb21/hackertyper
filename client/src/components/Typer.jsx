import { useState, useEffect, useRef } from 'react'

const Typer = ({ connected, emitKeystroke, sendClear, roomId, roomStatus }) => {
  const [text, setText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const typingTimeoutRef = useRef(null)

  const handleInputChange = async (e) => {
    const newText = e.target.value
    setText(newText)
    setIsTyping(true)

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
    }, 500)

    await emitKeystroke()
  }

  const handleClear = async () => {
    setText('')
    await sendClear()
  }

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div className="typer-container">
      <div className="status-bar">
        <div className="status">
          Connection: <span className={connected ? 'connected' : 'disconnected'}>
            {connected ? 'CONNECTED' : 'DISCONNECTED'}
          </span>
        </div>
        {roomId && (
          <div className="room-status">
            Room: <span className={roomStatus === 'joined' ? 'joined' : roomStatus === 'error' ? 'error' : 'waiting'}>
              {roomId} ({roomStatus === 'joined' ? '✓' : roomStatus === 'error' ? '✗' : '○'})
            </span>
          </div>
        )}
        <div className="typing-indicator">
          Status: <span className={isTyping ? 'typing' : ''}>
            {isTyping ? 'TYPING...' : 'IDLE'}
          </span>
        </div>
      </div>
      <div className="typer-input-container">
        <textarea
          className="typer-input"
          value={text}
          onChange={handleInputChange}
          placeholder="Start typing here..."
          spellCheck="false"
          autoFocus
        />
      </div>
      <div className="typer-controls">
        <button onClick={handleClear} className="clear-btn">CLEAR SCREEN</button>
      </div>
    </div>
  )
}

export default Typer