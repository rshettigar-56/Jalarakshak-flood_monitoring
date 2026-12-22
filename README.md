# JalaRakshak – IoT-Based Flood Monitoring and Early-Warning System

## Overview

JalaRakshak is an IoT-based flood monitoring and early-warning platform designed to monitor water levels and environmental conditions in real time. The system uses ESP32-based sensing stations to collect data and transmit it to a centralized monitoring dashboard.

The platform combines embedded systems, IoT communication, web technologies, and AI-assisted insights to provide a unified view of monitored locations and support timely flood-risk awareness.

## Problem Statement

Flooding can cause significant damage to infrastructure, agriculture, and human life. Conventional monitoring methods may not provide continuous, easily accessible information about changing water conditions.

JalaRakshak aims to address this challenge through continuous sensor monitoring and a centralized dashboard that makes the collected information easier to understand.

## Key Features

- Real-time water-level monitoring using two ultrasonic monitoring stations.
- Environmental monitoring using temperature and humidity sensors.
- Water-quality monitoring using TDS and turbidity sensors.
- Atmospheric pressure monitoring.
- Web-based dashboard for visualizing sensor readings.
- AI-powered assistant for interacting with monitoring information.
- Backend API for receiving and serving ESP32 sensor data.

## Hardware Components

| Component | Purpose |
|---|---|
| ESP32 | Main microcontroller and Wi-Fi communication |
| 2 × HC-SR04 | Water-level measurement |
| DHT22 | Temperature and humidity |
| TDS Sensor | Total dissolved solids measurement |
| Turbidity Sensor | Water turbidity measurement |
| BMP280 | Atmospheric pressure measurement |

## Software and Technologies

- **Frontend:** React.js, Vite, CSS
- **Backend:** Node.js, Express.js
- **AI Integration:** Google Gemini API
- **Hardware Programming:** Arduino IDE, ESP32
- **Communication:** Wi-Fi and HTTP REST API

## System Architecture

1. Sensors collect water-level and environmental measurements.
2. The ESP32 processes the readings and prepares sensor data in JSON format.
3. The ESP32 sends the data to the backend through an HTTP POST request.
4. The Node.js backend receives and stores the latest sensor readings in memory.
5. The React dashboard retrieves the readings and displays them.
6. The Gemini-powered assistant provides AI-assisted interaction with the platform.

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

**Hardware note:** HC-SR04 ECHO outputs require voltage-level reduction before connecting to ESP32 GPIO pins. Ensure analog sensor outputs do not exceed 3.3 V.

## Project Structure

```text
JalaRakshak/
├── public/
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── server/
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── firmware/
│   └── JalaRakshak_ESP32/
├── README.md
├── package.json
└── vite.config.js
```

## Running the Project

### 1. Clone the repository

```bash
git clone https://github.com/rshettigar-56/Jalarakshak-flood_monitoring.git
cd Jalarakshak-flood_monitoring
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Configure the backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` as a reference and configure your Gemini API key.

### 4. Start the backend

```bash
node server.js
```

### 5. Start the frontend

Open another terminal in the project root and run:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/sensors` | Receive ESP32 sensor readings |
| GET | `/api/sensors` | Retrieve the latest sensor readings |
| POST | `/api/chat` | AI assistant interaction |

## Calibration and Limitations

- Water-level readings depend on the configured sensor-to-bottom depth.
- TDS and turbidity measurements require calibration for reliable results.
- BMP280 measures atmospheric pressure.
- DHT22 measures ambient temperature and humidity, not water temperature.
- The backend currently stores the latest sensor data in memory; persistent database storage can be added in future versions.

## Future Enhancements

- Automated flood-risk classification and alert notifications.
- Historical sensor-data storage and trend analysis.
- GPS-enabled monitoring stations.
- Expanded monitoring coverage.
- Improved AI-assisted analysis and decision support.

## Project Status

JalaRakshak is an ongoing prototype integrating ESP32-based sensing, backend communication, and a real-time web dashboard.

---

**JalaRakshak – Water Intelligence & Disaster Monitoring Platform**