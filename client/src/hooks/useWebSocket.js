import { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'

export const useWebSocket = (serverUrl) => {
  const [connected, setConnected] = useState(false)
  const [code, setCode] = useState('')
  const [latency, setLatency] = useState(0)
  const [snippetsLoaded, setSnippetsLoaded] = useState(false)
  const [pingHistory, setPingHistory] = useState([])
  const socketRef = useRef(null)
  const codeStreamRef = useRef('')
  const positionRef = useRef(0)

  const getUrl = () => {
    return serverUrl || localStorage.getItem('serverUrl') || 'http://localhost:3000'
  }

  const fetchSnippets = async () => {
    try {
      const url = getUrl()
      const response = await fetch(`${url}/snippets`)
      const snippets = await response.json()
      
      const allSnippets = await Promise.all(
        snippets.map(async (snippet) => {
          const snippetResponse = await fetch(`${url}/snippet/${snippet}`)
          return await snippetResponse.text()
        })
      )
      
      codeStreamRef.current = allSnippets.join('\n')
      setSnippetsLoaded(true)
    } catch (error) {
      console.error('Failed to fetch snippets:', error)
    }
  }

  const generateNextChars = () => {
    const charsToAdd = Math.floor(Math.random() * 3) + 3
    let nextChunk = ''
    
    if (codeStreamRef.current.length > 0) {
      nextChunk = codeStreamRef.current.substring(positionRef.current, positionRef.current + charsToAdd)
      positionRef.current += charsToAdd
      
      if (positionRef.current >= codeStreamRef.current.length) {
        positionRef.current = 0
      }
    }
    
    return nextChunk
  }

  const resetCode = () => {
    setCode('')
    setPingHistory([])
    positionRef.current = 0
  }

  const emitKeystroke = async () => {
    try {
      const url = getUrl()
      await fetch(`${url}/type`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'keystroke' })
      })
    } catch (error) {
      console.error('Failed to emit keystroke:', error)
    }
  }

  const sendClear = async () => {
    try {
      const url = getUrl()
      await fetch(`${url}/type/clear`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })
    } catch (error) {
      console.error('Failed to send clear:', error)
    }
  }

  useEffect(() => {
    const socket = io(getUrl(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      fetchSnippets()
    })

    socket.on('disconnect', () => {
      setConnected(false)
    })

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
    })

    socket.on('keystroke', (data) => {
      if (data.timestamp) {
        const ping = Date.now() - data.timestamp
        setLatency(ping)
        setPingHistory(prev => [...prev, { timestamp: Date.now(), latency: ping }])
      }
      
      const nextChunk = generateNextChars()
      if (nextChunk) {
        setCode(prev => prev + nextChunk)
      }
    })

    socket.on('clear', () => {
      resetCode()
    })

    return () => {
      socket.disconnect()
    }
  }, [serverUrl])

  return { connected, code, latency, snippetsLoaded, pingHistory, resetCode, emitKeystroke, sendClear }
}
