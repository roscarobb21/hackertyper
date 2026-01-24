import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const PingHistory = ({ pingHistory, roomId }) => {
  const getLatencyClass = (latency) => {
    if (latency < 50) return 'low'
    if (latency < 150) return 'medium'
    return 'high'
  }

  const getLineColor = (latency) => {
    if (latency < 50) return '#0f0'
    if (latency < 150) return '#ff0'
    return '#f00'
  }

  const chartData = pingHistory.map((entry, index) => ({
    index: index + 1,
    latency: entry.latency,
    color: getLineColor(entry.latency)
  }))

  const exportToCSV = () => {
    if (pingHistory.length === 0) return

    const csvContent = [
      'timestamp,latency',
      ...pingHistory.map(entry => {
        const isoTimestamp = new Date(entry.timestamp).toISOString()
        return `${isoTimestamp},${entry.latency}`
      })
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    const roomPrefix = roomId ? `${roomId}-` : ''
    link.download = `ping-history-${roomPrefix}${Date.now()}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="ping-history">
      <h2 className="section-title">PING HISTORY</h2>
      
      <div className="export-section">
        <button className="export-btn" onClick={exportToCSV} disabled={pingHistory.length === 0}>
          Export CSV
        </button>
      </div>
      
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid stroke="#0f0" strokeDasharray="3 3" strokeOpacity={0.3} />
            <XAxis 
              dataKey="index" 
              stroke="#0f0" 
              label={{ value: 'Keystroke', position: 'insideBottom', offset: -5, fill: '#0f0' }}
            />
            <YAxis 
              stroke="#0f0" 
              label={{ value: 'Latency (ms)', angle: -90, position: 'insideLeft', fill: '#0f0' }}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #0f0', color: '#0f0' }}
              itemStyle={{ color: '#0f0' }}
              formatter={(value) => [`${value}ms`, 'Latency']}
              labelFormatter={(label) => `Keystroke #${label}`}
            />
            <Line 
              type="monotone" 
              dataKey="latency" 
              stroke="#0f0" 
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="table-section">
        <h3>DETAILED LOG</h3>
        <div className="ping-table-container">
          <table className="ping-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Latency (ms)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {pingHistory.length === 0 ? (
                <tr>
                  <td colSpan="3" className="no-data">No ping data available</td>
                </tr>
              ) : (
                 [...pingHistory].reverse().map((entry, index) => (
                   <tr key={index}>
                     <td>{new Date(entry.timestamp).toLocaleTimeString()}</td>
                     <td>{entry.latency}</td>
                    <td>
                      <span className={`status-badge ${getLatencyClass(entry.latency)}`}>
                        {entry.latency < 50 ? 'GOOD' : entry.latency < 150 ? 'OK' : 'POOR'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default PingHistory
