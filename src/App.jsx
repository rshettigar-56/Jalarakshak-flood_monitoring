
import { useState, useEffect, useRef } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'
const API_URL = 'http://localhost:3001'

const initialSensors = [
  { name: 'Station A Water Level', value: null, unit: 'cm', status: 'Waiting', icon: '〰', change: 'HC-SR04 · Live' },
  { name: 'Station B Water Level', value: null, unit: 'cm', status: 'Waiting', icon: '〰', change: 'HC-SR04 · Live' },
  { name: 'TDS Level', value: null, unit: 'ppm', status: 'Waiting', icon: '◇', change: 'Simulated demo value' },
  { name: 'Turbidity', value: null, unit: 'NTU', status: 'Waiting', icon: '◉', change: 'Simulated demo value' },
  { name: 'Temperature', value: null, unit: '°C', status: 'Waiting', icon: '♨', change: 'DHT22 · Shared live reading' },
  { name: 'Humidity', value: null, unit: '%', status: 'Waiting', icon: '☁', change: 'DHT22 · Shared live reading' },
  { name: 'Pressure', value: null, unit: 'hPa', status: 'Waiting', icon: '◌', change: 'Simulated demo value' },
]

const initialAlerts = [
  { id: 1, title: 'Water level rising', location: 'Monitoring Zone A', time: '10:42 AM', severity: 'Warning' },
  { id: 2, title: 'Sensor connection restored', location: 'Monitoring Zone C', time: '09:18 AM', severity: 'Resolved' },
  { id: 3, title: 'Heavy rainfall detected', location: 'Monitoring Zone B', time: '08:54 AM', severity: 'Info' },
]

const alertFilters = ['All', 'Critical', 'Warning', 'Info', 'Resolved']

const sensorLocations = {
  'Station A Water Level': 'Monitoring Station A',
  'Station B Water Level': 'Monitoring Station B',
  'TDS Level': 'Shared demo reading',
  Turbidity: 'Shared demo reading',
  Temperature: 'Shared DHT22',
  Humidity: 'Shared DHT22',
  Pressure: 'Shared demo reading',
}

// Sample coordinates for frontend demonstration only.
// Replace these with the actual GPS coordinates of your deployed stations.
const zones = [
  {
    name: 'Monitoring Station A',
    sensors: 6,
    coordinates: [20.5937, 78.9629],
    sensorNames: ['Station A Water Level', 'TDS Level', 'Turbidity', 'Temperature', 'Humidity', 'Pressure'],
  },
  {
    name: 'Monitoring Station B',
    sensors: 6,
    coordinates: [20.6010, 78.9750],
    sensorNames: ['Station B Water Level', 'TDS Level', 'Turbidity', 'Temperature', 'Humidity', 'Pressure'],
  },
]

const timeRanges = [
  { label: '1 MIN', value: 1 },
  { label: '5 MIN', value: 5 },
  { label: '15 MIN', value: 15 },
]

// Determine sensor status using demo thresholds
function getSensorStatus(name, value) {
  if (name === 'Water Level') {
    if (value >= 3.5) return 'Critical'
    if (value >= 3.0) return 'Warning'
    return 'Normal'
  }

  if (name === 'Rainfall') {
    if (value >= 70) return 'Critical'
    if (value >= 45) return 'Warning'
    return 'Normal'
  }

  if (name === 'Water Flow') {
    if (value < 5) return 'Critical'
    if (value < 10) return 'Warning'
    return 'Normal'
  }

  if (name === 'Water Quality') {
    if (value < 70) return 'Critical'
    if (value < 85) return 'Warning'
    return 'Good'
  }

  return 'Normal'
}

function getZoneStatus(zone, readings) {
  const zoneSensors = readings.filter((sensor) => zone.sensorNames.includes(sensor.name))
  if (zoneSensors.some((sensor) => sensor.status === 'Critical')) return 'Critical'
  if (zoneSensors.some((sensor) => sensor.status === 'Warning')) return 'Warning'
  return 'Normal'
}

function ZoneMapController({ zone }) {
  const map = useMap()

  useEffect(() => {
    if (zone) map.flyTo(zone.coordinates, 14, { duration: 0.8 })
  }, [map, zone?.coordinates?.[0], zone?.coordinates?.[1]])

  return null
}

function App() {
  const [activeSection, setActiveSection] = useState('overview')
  const [sensorReadings, setSensorReadings] = useState(initialSensors)
  const [backendConnected, setBackendConnected] = useState(false)
  const [alerts, setAlerts] = useState([])
  const [alertFilter, setAlertFilter] = useState('All')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [selectedRange, setSelectedRange] = useState(5)
  const [selectedZoneName, setSelectedZoneName] = useState('Monitoring Station A')
  const [chartData, setChartData] = useState([])

  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', text: 'Hello! I am JalaRakshak AI. I can help you understand your water-monitoring readings. What would you like to know?' },
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState('')

  // Read the latest ESP32 data from the Node.js backend.
  const refreshSensors = async () => {
    try {
      const response = await fetch(`${API_URL}/api/sensors`)
      if (!response.ok) throw new Error(`Sensor API returned ${response.status}`)
      const result = await response.json()
      setBackendConnected(true)

      if (!result.connected || !result.data) {
        setSensorReadings(initialSensors)
        return
      }

      const data = result.data
      const validReading = (value) =>
        typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null

      // Station-specific fields, with a legacy fallback for Station A.
      const stationA = validReading(data.stationA_WaterLevelCm ?? data.waterLevelCm)
      const stationB = validReading(data.stationB_WaterLevelCm)
      const temperature = validReading(data.temperatureC)
      const humidity = validReading(data.humidityPct ?? data.humidity)

      const nextSensors = [
        { ...initialSensors[0], value: stationA, status: stationA === null ? 'Waiting' : 'Live' },
        { ...initialSensors[1], value: stationB, status: stationB === null ? 'Waiting' : 'Live' },
        { ...initialSensors[2], value: validReading(data.tdsPpm), status: 'Simulated' },
        { ...initialSensors[3], value: validReading(data.turbidityNtu), status: 'Simulated' },
        { ...initialSensors[4], value: temperature, status: temperature === null ? 'Waiting' : 'Live' },
        { ...initialSensors[5], value: humidity, status: humidity === null ? 'Waiting' : 'Live' },
        { ...initialSensors[6], value: validReading(data.pressureHpa), status: 'Simulated' },
      ]

      setSensorReadings(nextSensors)
      setLastUpdated(new Date())

      // Do not chart invalid timeout readings such as -1.
      if (stationA !== null || stationB !== null) {
        const now = Date.now()
        setChartData((previous) => [
          ...previous,
          {
            timestamp: now,
            time: new Date(now).toLocaleTimeString(),
            stationAWaterLevel: stationA,
            stationBWaterLevel: stationB,
          },
        ].filter((point) => point.timestamp >= now - 15 * 60 * 1000))
      }
    } catch (error) {
      console.error('Sensor API error:', error)
      setBackendConnected(false)
    }
  }

  useEffect(() => {
    refreshSensors()
    const interval = setInterval(refreshSensors, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleChatSubmit = async (event) => {
    event.preventDefault()
    const message = chatInput.trim()
    if (!message || chatLoading) return

    setChatMessages((previous) => [...previous, { role: 'user', text: message }])
    setChatInput('')
    setChatLoading(true)
    setChatError('')

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to contact the AI assistant.')
      setChatMessages((previous) => [...previous, { role: 'assistant', text: result.reply }])
    } catch (error) {
      setChatError(error.message || 'Chat request failed.')
    } finally {
      setChatLoading(false)
    }
  }

  const filteredChartData = chartData.filter(
    (point) => point.timestamp >= Date.now() - selectedRange * 60 * 1000
  )
  const filteredAlerts = alertFilter === 'All'
    ? alerts
    : alerts.filter((alert) => alert.severity === alertFilter)

  const zoneSummaries = zones.map((zone) => {
    const zoneSensors = sensorReadings.filter((sensor) => zone.sensorNames.includes(sensor.name))
    const hasReadings = zoneSensors.some((sensor) => sensor.value !== null)
    return { ...zone, zoneSensors, status: !backendConnected ? 'Offline' : hasReadings ? 'Live' : 'Waiting' }
  })
  const selectedZone = zoneSummaries.find((zone) => zone.name === selectedZoneName) || zoneSummaries[0]
  const handleNavigation = (section) => setActiveSection(section)

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">J</div>
          <div>
            <h2>JalaRakshak</h2>
            <span>WATER INTELLIGENCE</span>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav>
          <a className={`nav-item ${activeSection === 'overview' ? 'active' : ''}`} href="#overview" onClick={() => handleNavigation('overview')}>▦ <span>Overview</span></a>
          <a className={`nav-item ${activeSection === 'monitoring' ? 'active' : ''}`} href="#monitoring" onClick={() => handleNavigation('monitoring')}>◉ <span>Live Monitoring</span></a>
          <a className={`nav-item ${activeSection === 'analytics' ? 'active' : ''}`} href="#analytics" onClick={() => handleNavigation('analytics')}>⌁ <span>AI Analytics</span></a>
          <a className={`nav-item ${activeSection === 'alerts' ? 'active' : ''}`} href="#alerts" onClick={() => handleNavigation('alerts')}>♧ <span>Alerts & Notifications</span></a>
          <a className={`nav-item ${activeSection === 'map' ? 'active' : ''}`} href="#map" onClick={() => handleNavigation('map')}>⌖ <span>Geospatial Map</span></a>
        </nav>

        <div className="nav-label second-label">MANAGEMENT</div>

        <nav>
          <a className={`nav-item ${activeSection === 'assistant' ? 'active' : ''}`} href="#assistant" onClick={() => handleNavigation('assistant')}>✧ <span>AI Assistant</span></a>
          <a className={`nav-item ${activeSection === 'devices' ? 'active' : ''}`} href="#devices" onClick={() => handleNavigation('devices')}>▣ <span>Device Management</span></a>
          <a className={`nav-item ${activeSection === 'settings' ? 'active' : ''}`} href="#settings" onClick={() => handleNavigation('settings')}>⚙ <span>Settings</span></a>
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-dot"></div>
          <div>
            <strong>{backendConnected ? 'Backend connected' : 'Backend offline'}</strong>
            <span>{backendConnected ? 'Sensor API reachable' : 'Start Node.js server'}</span>
          </div>
        </div>

      </aside>


      {/* MAIN CONTENT */}
      <main className="main-content" id="overview">

        {/* TOPBAR */}
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / <span>Overview</span></p>
            <h1>Dashboard Overview</h1>
          </div>

          <div className="topbar-right">
            <span className="live-indicator"><i></i> {backendConnected ? 'BACKEND CONNECTED' : 'BACKEND OFFLINE'}</span>
            <div className="avatar">RU</div>
          </div>
        </header>


        {/* WELCOME */}
        <section className="welcome">
          <div>
            <p className="eyebrow">WATER INTELLIGENCE PLATFORM</p>
            <h2>Good morning, Administrator</h2>
            <p>Here's what's happening across your monitoring network today.</p>
          </div>

          <div className="date-label">◷ &nbsp; Live monitoring enabled</div>
        </section>


        {/* SYSTEM STATUS */}
        <section className="status-banner">
          <div className="status-symbol">✓</div>

          <div>
            <strong>{backendConnected ? 'Monitoring station connected' : 'Waiting for backend connection'}</strong>
            <p>{backendConnected ? 'Live readings are being requested from the ESP32 backend.' : 'Start the Node.js backend and send sensor data from the ESP32.'}</p>
          </div>

          <span className="status-tag">{backendConnected ? 'CONNECTED' : 'OFFLINE'}</span>
        </section>


        {/* LIVE SENSOR MONITORING */}
        <section className="section-heading" id="monitoring">
          <div>
            <h3>Live Sensor Monitoring</h3>
            <p>ESP32 readings · Backend polling every 5 seconds</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span className="updated">
              ● Updated {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Waiting for readings'}
            </span>

            <button
              type="button"
              onClick={refreshSensors}
              style={{
                background: '#123044',
                color: '#35c5df',
                border: '1px solid #24536a',
                borderRadius: '6px',
                padding: '9px 14px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              ↻ Refresh
            </button>
          </div>
        </section>


        {/* SENSOR CARDS */}
        <section className="sensor-grid">

          {sensorReadings.map((sensor) => (
            <div className="sensor-card" key={sensor.name}>

              <div className="sensor-top">
                <span>{sensor.name}</span>
                <div className="sensor-icon">{sensor.icon}</div>
              </div>

              <div className="sensor-value">
                {sensor.value ?? '—'}<small> {sensor.unit}</small>
              </div>

              <div className="sensor-bottom">
                <span className={`normal-tag ${sensor.status.toLowerCase()}`}>
                  ● {sensor.status}
                </span>
                <span>{sensor.change}</span>
              </div>

            </div>
          ))}

        </section>


        {/* ANALYTICS AND ZONES */}
        <section className="content-grid" id="analytics">

          {/* WATER LEVEL CHART */}
          <div className="panel chart-panel">

            <div className="panel-heading">
              <div>
                <h3>Water Level Analytics</h3>
                <p>Live water level trends</p>
              </div>

              <span className="chart-unit">CENTIMETRES (cm)</span>
            </div>

            {/* TIME RANGE FILTERS */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '12px',
              marginBottom: '8px',
            }}>
              {timeRanges.map((range) => (
                <button
                  key={range.value}
                  type="button"
                  onClick={() => setSelectedRange(range.value)}
                  style={{
                    background: selectedRange === range.value ? '#123b50' : '#101c29',
                    color: selectedRange === range.value ? '#35c5df' : '#8295a8',
                    border: `1px solid ${selectedRange === range.value ? '#24718a' : '#263747'}`,
                    borderRadius: '5px',
                    padding: '7px 11px',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                >
                  {range.label}
                </button>
              ))}
            </div>

            {/* DYNAMIC RECHARTS GRAPH */}
            <div style={{ width: '100%', height: '240px', marginTop: '8px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={filteredChartData}
                  margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="waterGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#19b8d5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#19b8d5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#283747"
                    strokeDasharray="4 5"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="time"
                    tick={{ fill: '#8193a7', fontSize: 10 }}
                    axisLine={{ stroke: '#283747' }}
                    tickLine={false}
                    minTickGap={25}
                  />

                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fill: '#8193a7', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101c29',
                      border: '1px solid #263d50',
                      borderRadius: '7px',
                      color: '#eaf2fa',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: '#8fa5b9', marginBottom: '5px' }}
                    formatter={(value, name) => [
                      value == null ? 'No reading' : `${Number(value).toFixed(1)} cm`,
                      name,
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="stationAWaterLevel"
                    name="Station A"
                    stroke="#19b8d5"
                    strokeWidth={2.5}
                    fill="url(#waterGradient)"
                    connectNulls={false}
                    dot={false}
                    activeDot={{ r: 5, fill: '#19b8d5', stroke: '#ffffff', strokeWidth: 1 }}
                    isAnimationActive={true}
                  />
                  <Area
                    type="monotone"
                    dataKey="stationBWaterLevel"
                    name="Station B"
                    stroke="#e6a84b"
                    strokeWidth={2.5}
                    fill="none"
                    connectNulls={false}
                    dot={false}
                    activeDot={{ r: 5, fill: '#e6a84b', stroke: '#ffffff', strokeWidth: 1 }}
                    isAnimationActive={true}
                  />

                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '8px',
              color: '#8193a7',
              fontSize: '11px',
            }}>
              <span>Live ESP32 data · Station A and Station B</span>
              <span>{filteredChartData.length} readings displayed</span>
            </div>

          </div>


          {/* MONITORING ZONES */}
          <div className="panel zone-panel">

            <div className="panel-heading">
              <div>
                <h3>Monitoring Zones</h3>
                <p>Network health summary</p>
              </div>

              <span className="zone-count">{zones.length.toString().padStart(2, "0")}</span>
            </div>

            {zones.map((zone) => (
              <div className="zone-row" key={zone.name}>

                <div className="zone-icon">⌖</div>

                <div className="zone-info">
                  <strong>{zone.name}</strong>
                  <span>{zone.sensors} connected sensors</span>
                </div>

                <span className="zone-status">● Online</span>

              </div>
            ))}

            <div className="zone-footer">
              {zoneSummaries.filter((zone) => zone.zoneSensors.some((sensor) => sensor.value !== null)).length} / {zones.length} stations reporting
            </div>

          </div>

        </section>


        {/* ALERTS */}
        <section className="panel alerts-panel" id="alerts">

          <div className="panel-heading">
            <div>
              <h3>Recent Alerts & Events</h3>
              <p>Live event feed · Threshold rules have not been configured yet</p>
            </div>

            <span className="chart-unit">{alerts.length} EVENTS</span>
          </div>

          {/* ALERT SEVERITY FILTERS */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '16px 0' }}>
            {alertFilters.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setAlertFilter(filter)}
                style={{
                  background: alertFilter === filter ? '#123b50' : '#101c29',
                  color: alertFilter === filter ? '#35c5df' : '#8295a8',
                  border: `1px solid ${alertFilter === filter ? '#24718a' : '#263747'}`,
                  borderRadius: '5px',
                  padding: '7px 11px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                }}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="alert-list">
            {filteredAlerts.length > 0 ? (
              filteredAlerts.map((alert) => (
                <div className="alert-row" key={alert.id}>
                  <div className={`alert-marker ${alert.severity.toLowerCase()}`}></div>

                  <div className="alert-info">
                    <strong>{alert.title}</strong>
                    <span>{alert.location}</span>
                  </div>

                  <span className={`severity ${alert.severity.toLowerCase()}`}>
                    {alert.severity}
                  </span>

                  <time>{alert.time}</time>
                </div>
              ))
            ) : (
              <div className="placeholder-content" style={{ minHeight: '100px' }}>
                <h3>No {alertFilter.toLowerCase()} alerts</h3>
                <p>New events will appear here when sensor readings cross their configured thresholds.</p>
              </div>
            )}
          </div>

        </section>


        {/* GEOSPATIAL MAP */}
        <section className="panel extra-section" id="map">
          <div className="panel-heading">
            <div>
              <h3>Geospatial Monitoring</h3>
              <p>Select a zone to inspect its sensor readings and location</p>
            </div>
            <span className="chart-unit">DEMO LOCATION</span>
          </div>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px 16px',
            margin: '16px 0 12px',
            color: '#9aabbd',
            fontSize: '12px',
          }}>
            <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#22c55e', marginRight: 6 }} />Normal</span>
            <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#f59e0b', marginRight: 6 }} />Warning</span>
            <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#ef4444', marginRight: 6 }} />Critical</span>
            <span style={{ marginLeft: 'auto', color: '#71869b' }}>Sample coordinates · Update for your station</span>
          </div>

          <div className="zone-map-layout" style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '14px',
            alignItems: 'stretch',
          }}>
            <div className="map-container" style={{
              flex: '2 1 420px',
              width: '100%',
              height: '420px',
              minHeight: '320px',
              overflow: 'hidden',
              borderRadius: '9px',
              border: '1px solid #26394b',
              background: '#101c29',
            }}>
              <MapContainer
                center={selectedZone.coordinates}
                zoom={13}
                scrollWheelZoom={true}
                style={{ width: '100%', height: '100%' }}
              >
                <ZoneMapController zone={selectedZone} />
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {zoneSummaries.map((zone) => {
                  const markerColor = zone.status === 'Critical'
                    ? '#ef4444'
                    : zone.status === 'Warning'
                      ? '#f59e0b'
                      : '#22c55e'

                  return (
                    <CircleMarker
                      key={zone.name}
                      center={zone.coordinates}
                      radius={selectedZoneName === zone.name ? 13 : 10}
                      eventHandlers={{
                        click: () => setSelectedZoneName(zone.name),
                      }}
                      pathOptions={{
                        color: selectedZoneName === zone.name ? '#35c5df' : '#ffffff',
                        weight: selectedZoneName === zone.name ? 4 : 2,
                        fillColor: markerColor,
                        fillOpacity: 0.95,
                      }}
                    >
                      <Popup>
                        <div style={{ minWidth: '170px' }}>
                          <strong>{zone.name}</strong>
                          <p style={{ margin: '6px 0', color: markerColor, fontWeight: 700 }}>
                            {zone.status} status
                          </p>
                          {zone.zoneSensors.map((sensor) => (
                            <div key={sensor.name} style={{ fontSize: '12px', lineHeight: 1.7 }}>
                              <strong>{sensor.name}:</strong> {sensor.value ?? '—'} {sensor.unit}
                              <br />
                              Status: {sensor.status}
                            </div>
                          ))}
                          <small>{zone.sensors} registered sensors · Sample location</small>
                        </div>
                      </Popup>
                    </CircleMarker>
                  )
                })}
              </MapContainer>
            </div>

            <aside className="zone-selection-panel" style={{
              flex: '1 1 245px',
              minWidth: 0,
              padding: '14px',
              border: '1px solid #26394b',
              borderRadius: '9px',
              background: '#0c1723',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0, color: '#eaf2fa', fontSize: '15px' }}>Monitoring Zones</h3>
                  <p style={{ margin: '5px 0 0', color: '#8193a7', fontSize: '11px' }}>Select a zone to view details</p>
                </div>
                <span className="zone-count">{zones.length.toString().padStart(2, "0")}</span>
              </div>

              {zoneSummaries.map((zone) => {
                const isSelected = selectedZoneName === zone.name
                const statusColor = zone.status === 'Critical'
                  ? '#ef4444'
                  : zone.status === 'Warning'
                    ? '#f59e0b'
                    : '#22c55e'

                return (
                  <button
                    key={zone.name}
                    type="button"
                    onClick={() => setSelectedZoneName(zone.name)}
                    aria-pressed={isSelected}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px',
                      borderRadius: '7px',
                      border: `1px solid ${isSelected ? '#24718a' : '#26394b'}`,
                      background: isSelected ? '#123044' : '#101c29',
                      color: '#eaf2fa',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                      <strong style={{ fontSize: '13px' }}>{zone.name}</strong>
                      <span style={{ color: statusColor, fontSize: '11px', fontWeight: 700 }}>● {zone.status}</span>
                    </div>
                    <div style={{ color: '#8193a7', fontSize: '11px', marginTop: '5px' }}>
                      {zone.sensors} registered sensors
                    </div>
                  </button>
                )
              })}

              <div style={{ borderTop: '1px solid #26394b', paddingTop: '12px', marginTop: '2px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                  <strong style={{ color: '#eaf2fa', fontSize: '13px' }}>{selectedZone.name} details</strong>
                  <span style={{
                    color: selectedZone.status === 'Critical' ? '#ef4444' : selectedZone.status === 'Warning' ? '#f59e0b' : '#22c55e',
                    fontSize: '10px',
                    fontWeight: 700,
                  }}>{selectedZone.status.toUpperCase()}</span>
                </div>

                <p style={{ color: '#8193a7', fontSize: '11px', margin: '5px 0 10px' }}>
                  {selectedZone.zoneSensors.filter((sensor) => sensor.value !== null).length} live sensor readings received
                </p>

                {selectedZone.zoneSensors.length > 0 ? selectedZone.zoneSensors.map((sensor) => (
                  <div key={sensor.name} style={{
                    padding: '9px 0',
                    borderTop: '1px solid #1d3041',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <div>
                      <div style={{ color: '#cbd7e3', fontSize: '11px' }}>{sensor.name}</div>
                      <div style={{ color: '#8193a7', fontSize: '10px', marginTop: '3px' }}>{sensor.status}</div>
                    </div>
                    <strong style={{ color: '#eaf2fa', fontSize: '13px', whiteSpace: 'nowrap' }}>
                      {sensor.value ?? '—'} {sensor.unit}
                    </strong>
                  </div>
                )) : (
                  <p style={{ color: '#8193a7', fontSize: '11px' }}>
                    No individual demo readings are assigned to this zone yet.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </section>


        {/* AI ASSISTANT */}
        <section className="panel extra-section" id="assistant">
          <div className="panel-heading">
            <div>
              <h3>JalaRakshak AI Assistant</h3>
              <p>Ask questions about your sensor readings and water monitoring</p>
            </div>
            <span className="chart-unit">GEMINI AI</span>
          </div>

          <div style={{ background: '#0c1723', border: '1px solid #26394b', borderRadius: '10px', padding: '18px', marginTop: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #26394b', paddingBottom: '14px', marginBottom: '15px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#123b50', color: '#35c5df', display: 'grid', placeItems: 'center', fontSize: '20px' }}>✧</div>
              <div>
                <strong style={{ color: '#eaf2fa' }}>JalaRakshak AI</strong>
                <div style={{ color: '#22c55e', fontSize: '11px', marginTop: '4px' }}>● Assistant ready</div>
              </div>
            </div>

            <div aria-live="polite" style={{ minHeight: '220px', maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', padding: '8px 2px' }}>
              {chatMessages.map((message, index) => (
                <div key={index} style={{
                  alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%', padding: '12px 15px', borderRadius: '10px',
                  background: message.role === 'user' ? '#123b50' : '#162536',
                  color: '#eaf2fa', fontSize: '13px', lineHeight: 1.6,
                  whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
                }}>{message.text}</div>
              ))}
              {chatLoading && <div style={{ alignSelf: 'flex-start', background: '#162536', color: '#35c5df', padding: '12px', borderRadius: '9px', fontSize: '12px' }}>JalaRakshak AI is thinking...</div>}
            </div>

            {chatError && <p role="alert" style={{ color: '#ef4444', fontSize: '12px' }}>{chatError}</p>}

            <form onSubmit={handleChatSubmit} style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
              <input type="text" value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Ask about water level, TDS, turbidity..." disabled={chatLoading} aria-label="Message for JalaRakshak AI" style={{ flex: 1, minWidth: 0, padding: '13px', borderRadius: '7px', border: '1px solid #26394b', background: '#101c29', color: '#eaf2fa', outline: 'none' }} />
              <button type="submit" disabled={chatLoading || !chatInput.trim()} style={{ padding: '0 20px', borderRadius: '7px', border: 'none', background: '#087f9c', color: '#ffffff', fontWeight: 600, cursor: chatLoading ? 'wait' : 'pointer' }}>
                {chatLoading ? '...' : 'Send ↗'}
              </button>
            </form>
            <p style={{ color: '#71869b', fontSize: '10px', marginTop: '12px' }}>Responses use the latest sensor snapshot received by the backend. Verify critical readings independently.</p>
          </div>
        </section>


        {/* DEVICE MANAGEMENT */}
        <section className="panel extra-section" id="devices">

          <div className="panel-heading">
            <div>
              <h3>Device Management</h3>
              <p>Manage connected ESP32 devices and sensors</p>
            </div>

            <span className="chart-unit">HARDWARE</span>
          </div>

          <div className="placeholder-content">
            <span className="placeholder-icon">▣</span>
            <h3>6 Sensor Types Configured</h3>
            <p>One ESP32 monitoring station · Water level, TDS, turbidity, temperature, humidity and pressure.</p>
          </div>

        </section>


        {/* SETTINGS */}
        <section className="panel extra-section" id="settings">

          <div className="panel-heading">
            <div>
              <h3>System Settings</h3>
              <p>Configure your JalaRakshak platform</p>
            </div>

            <span className="chart-unit">CONFIGURATION</span>
          </div>

          <div className="placeholder-content">
            <span className="placeholder-icon">⚙</span>
            <h3>Platform Configuration</h3>
            <p>Manage user preferences, notification settings and monitoring thresholds.</p>
          </div>

        </section>


        {/* FOOTER */}
        <footer>
          JalaRakshak © 2026
          <span>Water Intelligence & Disaster Monitoring Platform</span>
        </footer>

      </main>

    </div>
  )
}

export default App