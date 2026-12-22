require('dotenv').config()

const express = require('express')
const cors = require('cors')

const app = express()
const PORT = Number(process.env.PORT) || 3001

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  })
)

app.use(express.json({ limit: '1mb' }))

// Store the latest ESP32 sensor readings in memory
let latestSensorData = null

const SYSTEM_INSTRUCTION = [
  'You are JalaRakshak AI Assistant, an intelligent water monitoring assistant.',
  'Your purpose is to help users understand water levels, rainfall, water flow, water quality, flood risks, monitoring zones, and alerts.',
  'Be clear, professional, and concise. Explain technical terms in simple language.',
  'Never invent sensor readings, alerts, or monitoring data.',
  'If information is unavailable, clearly say so.',
].join('\n')

async function startServer() {
  try {
    // =====================================
    // INITIALIZE GEMINI
    // =====================================
    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing from the .env file')
    }

    const { GoogleGenAI } = await import('@google/genai')

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        apiVersion: 'v1beta',
      },
    })

    // =====================================
    // 1. BACKEND HEALTH CHECK
    // =====================================
    app.get('/api/health', (req, res) => {
      res.json({
        status: 'OK',
        message: 'JalaRakshak backend is running',
        sensorDataReceived: latestSensorData !== null,
      })
    })

    // =====================================
    // 2. RECEIVE ESP32 SENSOR DATA
    // =====================================
    app.post('/api/sensors', (req, res) => {
      const readings = req.body

      if (!readings || typeof readings !== 'object' || Array.isArray(readings)) {
        return res.status(400).json({
          error: 'Invalid sensor data',
        })
      }

      latestSensorData = {
        ...readings,
        deviceId: readings.deviceId || 'ESP32-01',
        receivedAt: new Date().toISOString(),
      }

      console.log('New ESP32 readings:', latestSensorData)

      return res.status(201).json({
        success: true,
        message: 'Sensor data received successfully',
        data: latestSensorData,
      })
    })

    // =====================================
    // 3. SEND SENSOR DATA TO REACT
    // =====================================
    app.get('/api/sensors', (req, res) => {
      res.json({
        connected: latestSensorData !== null,
        data: latestSensorData,
      })
    })

    // =====================================
    // 4. GEMINI AI CHATBOT
    // =====================================
    app.post('/api/chat', async (req, res) => {
      try {
        const { message } = req.body || {}

        if (typeof message !== 'string' || !message.trim()) {
          return res.status(400).json({
            error: 'Please enter a message.',
          })
        }

        if (message.length > 4000) {
          return res.status(400).json({
            error: 'Message is too long. Maximum 4000 characters.',
          })
        }

        const sensorContext = latestSensorData
          ? `Latest ESP32 sensor snapshot: ${JSON.stringify(latestSensorData)}`
          : 'Latest ESP32 sensor snapshot: None received yet.'

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: `${sensorContext}\n\nUser question: ${message.trim()}`,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            maxOutputTokens: 800,
          },
        })

        const reply = typeof response.text === 'string' ? response.text.trim() : ''

        if (!reply) {
          return res.status(502).json({
            error: 'Gemini did not return a response. Please try again.',
          })
        }

        return res.json({ reply })
      } catch (error) {
        console.error('Gemini API error:', error?.message || error)

        return res.status(500).json({
          error: 'Unable to generate a response. Please try again.',
        })
      }
    })

    // =====================================
    // 5. START SERVER
    // =====================================
    app.listen(PORT, () => {
      console.log('-----------------------------------')
      console.log(' JalaRakshak Backend is Running!')
      console.log(` http://localhost:${PORT}`)
      console.log('-----------------------------------')
    })
  } catch (error) {
    console.error('Backend startup failed:', error?.message || error)
    process.exit(1)
  }
}

startServer()