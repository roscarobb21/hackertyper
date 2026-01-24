import React, { useState, useEffect } from 'react'
import CodeDisplay from './components/CodeDisplay'
import PingHistory from './components/PingHistory'
import Typer from './components/Typer'
import { useWebSocket } from './hooks/useWebSocket'

function App() {
  const [serverUrl, setServerUrl] = useState('http://localhost:3000')
  const [activeTab, setActiveTab] = useState('code')
  const [role, setRole] = useState('hacker')
  const { connected, code, latency, snippetsLoaded, pingHistory, resetCode } = useWebSocket(serverUrl)

  useEffect(() => {
    const savedUrl = localStorage.getItem('serverUrl')
    if (savedUrl) {
      setServerUrl(savedUrl)
    }
  }, [])

  useEffect(() => {
    const savedRole = localStorage.getItem('role')
    if (savedRole) {
      setRole(savedRole)
    }
  }, [])

  const handleServerUrlChange = (e) => {
    setServerUrl(e.target.value)
    localStorage.setItem('serverUrl', e.target.value)
  }

  const handleRoleChange = (e) => {
    const newRole = e.target.value
    setRole(newRole)
    localStorage.setItem('role', newRole)
  }


  return (
    <div className="app">
      <header>
        <div className="header-left">
          <h1>HACKERTYPER</h1>
          <div className="role-dropdown">
            <label htmlFor="role">Role:</label>
            <select
              id="role"
              value={role}
              onChange={handleRoleChange}
              className="role-select"
            >
              <option value="hacker">Hacker</option>
              <option value="typer">Typer</option>
            </select>
          </div>
          <div className="tab-nav">
            <button 
              className={`tab-btn ${activeTab === 'code' ? 'active' : ''}`}
              onClick={() => setActiveTab('code')}
            >
              CODE
            </button>
            <button 
              className={`tab-btn ${activeTab === 'ping' ? 'active' : ''}`}
              onClick={() => setActiveTab('ping')}
            >
              PING
            </button>
          </div>
        </div>
        <div className="header-right">
          <div className="server-config">
            <label htmlFor="server-url">Server URL:</label>
            <input
              id="server-url"
              type="text"
              value={serverUrl}
              onChange={handleServerUrlChange}
              placeholder="http://localhost:3000"
            />
          </div>
          <button onClick={resetCode} className="clear-btn">CLEAR SCREEN</button>
        </div>
      </header>
      <main>
        {role === 'hacker' ? (
          activeTab === 'code' ? (
            <CodeDisplay code={code} connected={connected} latency={latency} snippetsLoaded={snippetsLoaded} />
          ) : (
            <PingHistory pingHistory={pingHistory} />
          )
        ) : (
          <Typer serverUrl={serverUrl} />
        )}
      </main>
    </div>
  )
}

export default App
