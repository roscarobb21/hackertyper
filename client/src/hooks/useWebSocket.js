import { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'

export const useWebSocket = (serverUrl, roomId = '', role = 'hacker') => {
  const [connected, setConnected] = useState(false)
  const [code, setCode] = useState('')
  const [latency, setLatency] = useState(0)
  const [snippetsLoaded, setSnippetsLoaded] = useState(false)
  const [pingHistory, setPingHistory] = useState([])
  const [roomStatus, setRoomStatus] = useState('disconnected')
  const socketRef = useRef(null)
  const codeStreamRef = useRef('')
  const positionRef = useRef(0)
  const roomIdRef = useRef(roomId)
  const roleRef = useRef(role)

  useEffect(() => {
    roleRef.current = role
    console.log(`[DEBUG] roleRef synced to: ${role}`)
  }, [role])

  useEffect(() => {
    roomIdRef.current = roomId
    console.log(`[DEBUG] roomIdRef synced to: ${roomId}`)
  }, [roomId])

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
      const effectiveRoomId = roomIdRef.current || 'default'
      await fetch(`${url}/type?room_id=${effectiveRoomId}`, {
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
      const effectiveRoomId = roomIdRef.current || 'default'
      await fetch(`${url}/type/clear?room_id=${effectiveRoomId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })
    } catch (error) {
      console.error('Failed to send clear:', error)
    }
  }

  const setupSocketListeners = (socket) => {
    socket.on('connect', () => {
      setConnected(true)
      fetchSnippets()
      
      if (!roomIdRef.current) {
        console.log(`[DEBUG] Socket connected but no roomId set - cannot join room`)
        setRoomStatus('error')
        return
      }
      
      if (!roleRef.current) {
        console.log(`[DEBUG] Socket connected but no role set - cannot join room`)
        setRoomStatus('error')
        return
      }
      
      const validRoles = ['hacker', 'typer']
      if (!validRoles.includes(roleRef.current)) {
        console.log(`[DEBUG] Socket connected but invalid role: ${roleRef.current} - cannot join room`)
        setRoomStatus('error')
        return
      }
      
      console.log(`[DEBUG] Socket connected, joining room: ${roomIdRef.current} as ${roleRef.current}`)
      socket.emit('join_room', { roomId: roomIdRef.current, role: roleRef.current })
    })

    socket.on('disconnect', () => {
      console.log(`[DEBUG] Socket disconnected from server`)
      setConnected(false)
      setRoomStatus('disconnected')
    })

    socket.on('connect_error', (error) => {
      console.error('[DEBUG] Socket connection error:', error)
    })

    socket.on('room_joined', ({ roomId }) => {
      console.log(`[DEBUG] Room joined event received: ${roomId}`)
      setRoomStatus('joined')
    })

    socket.on('room_error', ({ error, message }) => {
      console.log(`[DEBUG] Room error: ${error} - ${message}`)
      setRoomStatus('error')
    })

    socket.on('room_left', ({ roomId }) => {
      console.log(`[DEBUG] Room left event received: ${roomId}`)
      setRoomStatus('disconnected')
    })

    socket.on('keystroke', (data) => {
      console.log(`[DEBUG] Keystroke received: roomId=${data.roomId}, myRoom=${roomIdRef.current}`)
      if (!data.roomId || data.roomId !== roomIdRef.current) {
        console.log(`[DEBUG] Keystroke filtered out - room mismatch`)
        return
      }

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
      console.log(`[DEBUG] Clear event received`)
      resetCode()
    })
  }

  const connect = (connectRoomId) => {
    if (socketRef.current && socketRef.current.connected) {
      console.log('[DEBUG] Already connected, skipping')
      return
    }

    if (connectRoomId) {
      roomIdRef.current = connectRoomId.toLowerCase()
      console.log(`[DEBUG] Setting roomId to: ${roomIdRef.current}`)
    }

    console.log(`[DEBUG] Creating socket connection to: ${getUrl()}`)
    const socket = io(getUrl(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    })

    socketRef.current = socket
    setupSocketListeners(socket)
  }

  const disconnect = () => {
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
    setRoomStatus('disconnected')
  }

  return { connected, code, latency, snippetsLoaded, pingHistory, resetCode, emitKeystroke, sendClear, roomStatus, connect, disconnect, roomId: roomIdRef.current }
}
