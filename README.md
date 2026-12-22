# 🌊 JalaRakshak – IoT-Based Flood Monitoring and Early-Warning System

## Overview

JalaRakshak is an IoT-based flood monitoring and early-warning platform designed to monitor water levels and environmental conditions in real time.

The system uses ESP32-powered monitoring stations to collect sensor data and transmit it to a centralized web dashboard. By integrating embedded systems, IoT communication, web technologies, and AI-assisted insights, JalaRakshak aims to improve flood awareness and support timely monitoring of changing water conditions.

## Problem Statement

Flooding can cause significant damage to infrastructure, agriculture, and human life. Conventional monitoring methods may not always provide continuous and easily accessible information about changing water conditions.

JalaRakshak addresses this challenge through sensor-based monitoring and a centralized dashboard that presents water-level and environmental measurements in an accessible format.

## Key Features

- **Dual-station water-level monitoring:** Uses two ultrasonic sensors to monitor water levels at separate locations.
- **Environmental monitoring:** Measures temperature and humidity using DHT22.
- **Water-quality monitoring:** Uses TDS and turbidity sensors.
- **Atmospheric pressure monitoring:** Uses BMP280.
- **Real-time dashboard:** Displays sensor readings through a React-based interface.
- **AI-powered assistant:** Integrates Google Gemini for AI-assisted interaction.
- **ESP32 communication:** Sends sensor data to the backend using HTTP requests.

## System Architecture

The system consists of three main layers:

1. **Sensing Layer:** ESP32 collects readings from the connected sensors.
2. **Backend Layer:** Node.js and Express receive sensor data through REST API endpoints.
3. **Application Layer:** React dashboard displays the received information and provides AI-assisted interaction.

### Data Flow

1. Sensors collect water-level and environmental measurements.
2. ESP32 processes the readings and formats them as JSON.
3. ESP32 sends the readings to the backend through an HTTP POST request.
4. The backend receives and stores the latest sensor payload in memory.
5. The frontend retrieves the readings and updates the dashboard.
6. The AI assistant provides additional interaction through the Gemini API.

## Hardware Components

| Component | Purpose |
|---|---|
| ESP32 | Main microcontroller and Wi-Fi communication |
| 2 × HC-SR04 | Water-level measurement |
| DHT22 | Temperature and humidity measurement |
| TDS Sensor | Total dissolved solids measurement |
| Turbidity Sensor | Water turbidity measurement |
| BMP280 | Atmospheric pressure measurement |

## ESP32 Pin Configuration

| Component | ESP32 GPIO |
|---|---|
| Station A HC-SR04 TRIG | GPIO 19 |
| Station A HC-SR04 ECHO | GPIO 17 |
| Station B HC-SR04 TRIG | GPIO 5 |
| Station B HC-SR04 ECHO | GPIO 18 |
| DHT22 DATA | GPIO 4 |
| TDS Analog Output | GPIO 34 |
| Turbidity Analog Output | GPIO 35 |
| BMP280 SDA | GPIO 21 |
| BMP280 SCL | GPIO 22 |

**Hardware precautions:**
- HC-SR04 ECHO outputs are typically 5V. Use voltage dividers before connecting them to ESP32 GPIO pins.
- Ensure analog sensor outputs do not exceed 3.3V.
- All connected modules must share a common ground.
- DHT22 provides ambient temperature and humidity measurements.

## Software and Technologies

| Technology | Application |
|---|---|
| ESP32 | Sensor acquisition and communication |
| Arduino IDE | Firmware development |
| React.js | Frontend dashboard |
| Vite | Frontend development environment |
| Node.js | Backend runtime |
| Express.js | REST API |
| Google Gemini API | AI assistant |
| CSS | Dashboard styling |

## Project Structure

```text
JalaRakshak/
│
├── firmware/
│   └── JalaRakshak_ESP32/
│       └── JalaRakshak_ESP32.ino
│
├── server/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
│
├── public/
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── eslint.config.js
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/rshettigar-56/Jalarakshak-flood_monitoring.git
cd Jalarakshak-flood_monitoring
```

### 2. Set up the frontend

Install the frontend dependencies:

```bash
npm install
```

### 3. Set up the backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure your Gemini API key in the local `.env` file.

Example:

```env
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
```

Never upload the actual `.env` file or API key to GitHub.

### 4. Start the backend

From the server directory:

```bash
node server.js
```

The backend runs on port 3001.

### 5. Start the frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## ESP32 Firmware Setup

1. Open `firmware/JalaRakshak_ESP32/JalaRakshak_ESP32.ino` in Arduino IDE.
2. Install the required libraries:
   - Adafruit BMP280 Library
   - Adafruit Unified Sensor
   - DHT Sensor Library
3. Install ESP32 board support through Arduino IDE Boards Manager.
4. Configure your Wi-Fi credentials and backend IP address.
5. Select the appropriate ESP32 board and COM port.
6. Verify and upload the firmware.

**Network configuration:** The ESP32 and backend computer must be connected to the same network. Update the backend IP address in the firmware if the computer's local IP changes.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend status |
| POST | `/api/sensors` | Receive sensor readings from ESP32 |
| GET | `/api/sensors` | Retrieve the latest sensor readings |
| POST | `/api/chat` | Interact with the AI assistant |

## Calibration and Limitations

- Water-level readings depend on the configured sensor-to-bottom depth.
- TDS readings require appropriate calibration for accurate measurements.
- Turbidity conversion to NTU is sensor-module dependent and requires calibration.
- BMP280 measures atmospheric pressure, not underwater pressure.
- DHT22 measures ambient air temperature, not water temperature.
- The backend currently stores the latest sensor data in memory. Persistent database storage can be introduced in future versions.

## Future Enhancements

- Automated flood-risk classification.
- SMS and mobile notifications for critical water-level conditions.
- Historical sensor-data storage and analysis.
- GPS-enabled monitoring stations.
- Expanded monitoring coverage.
- Improved AI-assisted flood-risk insights.
- Integration with additional environmental sensors.

## Project Status

JalaRakshak is an ongoing prototype integrating ESP32-based sensing, backend communication, and a web-based monitoring dashboard.

---

**JalaRakshak – Water Intelligence & Disaster Monitoring Platform**