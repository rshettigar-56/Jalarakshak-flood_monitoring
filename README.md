# Jalarakshak-flood_monitoring
An IoT-based flood monitoring and early-warning platform featuring ESP32-powered water-level monitoring, environmental sensing, real-time dashboards, and AI-assisted insights. Built using React, Node.js, ESP32, and Gemini AI. Includes live sensor data and simulated readings for demonstration.

# 🌊 JalaRakshak – IoT-Based Flood Monitoring & Early Warning System

**An intelligent IoT platform for real-time water-level monitoring, water-quality assessment, and environmental monitoring.**

JalaRakshak is an IoT-based flood monitoring and emergency response platform designed to monitor water levels and environmental parameters through multiple sensor stations.

The system integrates ESP32-based sensor nodes, a Node.js backend, a React-based monitoring dashboard, and Google's Gemini AI to provide real-time sensor visualization and AI-assisted insights.

---

## 🚀 Project Overview

Flooding can cause significant damage to infrastructure, agriculture, and human life. Early detection and timely alerts can help reduce these risks.

JalaRakshak aims to provide a centralized monitoring platform that collects sensor data from multiple monitoring stations and displays it through an interactive dashboard.

The ESP32 collects readings from ultrasonic, temperature, humidity, water-quality, and atmospheric-pressure sensors. The collected data is transmitted over Wi-Fi to a Node.js backend, which makes it available to the React dashboard.

An AI-powered assistant, integrated using the Gemini API, helps users interpret monitoring information.

## ✨ Key Features

- **Multi-Station Water-Level Monitoring:** Independent water-level measurements from Monitoring Station A and B.
- **Real-Time Environmental Monitoring:** Shared DHT22 sensor provides temperature and humidity readings to both stations.
- **Water Quality Monitoring:** Analog TDS and turbidity sensors measure water-quality parameters.
- **Atmospheric Pressure Monitoring:** BMP280 sensor provides live atmospheric pressure readings.
- **Real-Time Dashboard:** Centralized visualization of sensor readings and monitoring stations.
- **Water-Level Analytics:** Graphical representation of water-level measurements.
- **AI Assistant:** Gemini-powered chatbot for interpreting sensor readings and answering monitoring-related questions.
- **Wi-Fi Connectivity:** ESP32 transmits sensor readings to the backend using HTTP POST requests.

---

## 🛠️ Technology Stack

### Hardware

| Component | Purpose |
|---|---|
| ESP32 Development Board | Main microcontroller and Wi-Fi communication |
| HC-SR04 Ultrasonic Sensor × 2 | Water-level monitoring |
| DHT22 | Temperature and humidity monitoring |
| TDS Sensor Module | Total dissolved solids measurement |
| Turbidity Sensor Module | Water clarity measurement |
| BMP280 | Atmospheric pressure measurement |
| Resistors | Ultrasonic ECHO voltage dividers |

### Software

- React.js
- Vite
- Node.js
- Express.js
- Google Gemini API
- Recharts
- React Leaflet
- Arduino IDE
- C/C++ (ESP32 firmware)

---

## 🔌 Hardware Configuration

The current prototype uses two independent ultrasonic monitoring stations and a shared set of environmental and water-quality sensors.

### ESP32 Pin Configuration

| Component | Sensor Pin | ESP32 GPIO |
|---|---|---|
| Station A HC-SR04 | TRIG | GPIO 19 |
| Station A HC-SR04 | ECHO | GPIO 17 |
| Station B HC-SR04 | TRIG | GPIO 5 |
| Station B HC-SR04 | ECHO | GPIO 18 |
| DHT22 | DATA | GPIO 4 |
| TDS Sensor | Analog Output | GPIO 34 |
| Turbidity Sensor | Analog Output | GPIO 35 |
| BMP280 | SDA | GPIO 21 |
| BMP280 | SCL | GPIO 22 |

### Power and Communication

- ESP32 operates using 3.3V GPIO logic.
- HC-SR04 sensors are powered using 5V.
- Voltage dividers are used on both ultrasonic ECHO connections to reduce the 5V signal to approximately 3.3V.
- DHT22 is powered using 3.3V.
- BMP280 communicates through the I2C interface.
- TDS and turbidity modules provide analog readings to the ESP32 ADC inputs.

**Important:** Ensure that the analog outputs connected to GPIO 34 and GPIO 35 never exceed the ESP32's 3.3V input limit. Use appropriate voltage scaling if required by the sensor module.

---

## 📊 Sensor Monitoring

| Parameter | Sensor | Data Type |
|---|---|---|
| Station A Water Level | HC-SR04 | Live |
| Station B Water Level | HC-SR04 | Live |
| Air Temperature | DHT22 | Live |
| Humidity | DHT22 | Live |
| Total Dissolved Solids (TDS) | TDS Sensor | Live |
| Turbidity | Turbidity Sensor | Live |
| Atmospheric Pressure | BMP280 | Live |

### Sensor Functionality

**1. Water-Level Monitoring – HC-SR04**

Two ultrasonic sensors independently measure the distance between the sensor and the water surface.

Water level is calculated using:

`Water Level = Container Depth - Measured Distance`

Each monitoring station has its own configurable container-depth value.

**2. Temperature and Humidity – DHT22**

A single DHT22 sensor measures ambient temperature and relative humidity. The same readings are shared between Monitoring Station A and Monitoring Station B.

**3. Total Dissolved Solids – TDS Sensor**

The analog TDS module measures the electrical characteristics of water and estimates the total dissolved solids concentration in parts per million (ppm).

Temperature compensation is applied using the DHT22 temperature reading.

**4. Turbidity – Turbidity Sensor**

The analog turbidity sensor estimates water clarity based on its optical response.

The output is converted into an approximate turbidity value in NTU using a calibration equation. Accurate NTU measurements require calibration against known turbidity standards.

**5. Atmospheric Pressure – BMP280**

The BMP280 communicates with the ESP32 through I2C and measures atmospheric pressure in hectopascals (hPa).

---

## 🏗️ System Architecture

```text
       MONITORING STATION A
          HC-SR04 Sensor
                 |
                 |
       MONITORING STATION B
          HC-SR04 Sensor
                 |
                 |
          Shared Sensors
       +---------+---------+
       |         |         |
     DHT22      TDS     Turbidity
       |         |         |
       +---------+---------+
                 |
              BMP280
                 |
                 v
               ESP32
                 |
              Wi-Fi
                 |
                 v
          Node.js Backend
                 |
             REST API
                 |
                 v
          React Dashboard
                 |
       +---------+---------+
       |         |         |
    Live Data  Analytics  AI Assistant
                           |
                       Gemini API
```

---

## 📡 Backend API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend health |
| POST | `/api/sensors` | Receive ESP32 sensor readings |
| GET | `/api/sensors` | Retrieve the latest sensor readings |
| POST | `/api/chat` | Communicate with the Gemini AI assistant |

### Example Sensor Data Payload

```json
{
  "deviceId": "ESP32-01",
  "stationA_DistanceCm": 8.5,
  "stationB_DistanceCm": 10.2,
  "stationA_WaterLevelCm": 11.5,
  "stationB_WaterLevelCm": 9.8,
  "temperatureC": 28.5,
  "humidityPct": 71.0,
  "tdsPpm": 180.0,
  "turbidityNtu": 8.2,
  "pressureHpa": 1008.6,
  "tdsSource": "LIVE",
  "turbiditySource": "LIVE",
  "pressureSource": "LIVE"
}
```

*Example values are illustrative and not actual measurements.*

---

## 💻 Getting Started

### Prerequisites

- Node.js and npm
- Arduino IDE
- ESP32 board support package
- Required sensor libraries
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/JalaRakshak-IoT.git
cd JalaRakshak-IoT
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure the Backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file inside the server directory:

```env
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Never commit API keys or environment files to GitHub.

### 4. Start the Backend

```bash
node server.js
```

The backend runs on port `3001`.

### 5. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the development URL provided by Vite, usually:

```text
http://localhost:5173
```

### 6. Upload ESP32 Firmware

1. Open the ESP32 firmware sketch in Arduino IDE.
2. Configure your Wi-Fi SSID and password locally.
3. Update the backend URL with your computer's local network IP address.
4. Install the required libraries:
   - Adafruit BMP280 Library
   - Adafruit Unified Sensor
   - DHT Sensor Library
5. Select the appropriate ESP32 board and COM port.
6. Upload the firmware.

Example backend URL:

```cpp
const char* serverURL =
  "http://YOUR_LAPTOP_IP:3001/api/sensors";
```

Ensure the ESP32 and laptop are connected to the same Wi-Fi network. The classic ESP32 requires 2.4 GHz Wi-Fi.

---

## 🔮 Future Enhancements

- GPS integration for geographically accurate monitoring stations.
- Automated flood-risk assessment using multiple sensor parameters.
- Threshold-based emergency alerts and notifications.
- Cloud-based sensor data storage and historical analysis.
- Rainfall and water-flow monitoring.
- Mobile application for emergency monitoring.
- Deployment of additional monitoring stations.
- Improved sensor calibration and environmental validation.
- Predictive flood analysis using machine learning.

---

## 🎯 Project Objective

The primary objective of JalaRakshak is to develop an intelligent and scalable IoT-based water monitoring platform that supports early flood detection through real-time sensor measurements, centralized visualization, and AI-assisted analysis.

The current implementation is a functional prototype intended for demonstration, testing, and further development.

## 👨‍💻 Project Domains

- Embedded Systems
- Internet of Things (IoT)
- Sensor Interfacing
- Real-Time Monitoring
- Web Development
- Artificial Intelligence

---

**JalaRakshak – Smarter Water Monitoring. Safer Communities.** 🌊
