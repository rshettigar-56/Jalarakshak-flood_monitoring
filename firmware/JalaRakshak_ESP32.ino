#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_BMP280.h>
#include "DHT.h"

// ---------------- WIFI ----------------

const char* ssid = "wifi name";
const char* password = "password";

const char* serverURL =
  "http://10.86.37.214:3001/api/sensors";

// ---------------- SENSOR PINS ----------------

// Monitoring Station A (Ultrasonic)
#define TRIG_A 19
#define ECHO_A 17

// Monitoring Station B (Ultrasonic)
#define TRIG_B 5
#define ECHO_B 18

// Shared DHT22
#define DHT_PIN 4
#define DHT_TYPE DHT22

// Live Analog Sensors (ADC1 - Wi-Fi safe, 3.3V max)
#define TDS_PIN 34
#define TURBIDITY_PIN 35

// Live I2C Pressure Sensor (BMP280)
#define I2C_SDA 21
#define I2C_SCL 22
#define BMP280_ADDR 0x76 // Change to 0x77 if your module uses that address

DHT dht(DHT_PIN, DHT_TYPE);
Adafruit_BMP280 bmp;
bool bmpAvailable = false;

// Set actual sensor-to-container-bottom
// distance separately for each station.
const float DEPTH_A = 20.0;
const float DEPTH_B = 20.0;

// Optional calibration factors (adjust to your modules/water temp)
const float VREF = 3.3f;
const float ADC_MAX = 4095.0f;
const float TDS_CALIBRATION = 1.0f;

// ---------------- ULTRASONIC FUNCTION ----------------

float readDistance(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(3);

  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);

  digitalWrite(trigPin, LOW);

  long duration = pulseIn(echoPin, HIGH, 30000);

  if (duration == 0) {
    return -1.0f;
  }

  return (duration * 0.0343f) / 2.0f;
}

float calculateWaterLevel(float distance, float depth) {
  if (distance < 0 || distance > depth) {
    return -1.0f;
  }

  return depth - distance;
}

// ---------------- LIVE SENSOR FUNCTIONS ----------------

float readAnalogVoltage(int pin, int samples = 16) {
  long sum = 0;
  for (int i = 0; i < samples; i++) {
    sum += analogRead(pin);
    delayMicroseconds(500);
  }
  float avgRaw = (float)sum / samples;
  return (avgRaw / ADC_MAX) * VREF;
}

float readLiveTDS(float temperatureC) {
  float voltage = readAnalogVoltage(TDS_PIN, 16);
  float tempComp = 1.0f + 0.02f * (temperatureC - 25.0f);
  float compVoltage = voltage / tempComp;

  // Standard cubic polynomial approximation for Gravity-style TDS modules (ppm)
  float tds = (133.42f * compVoltage * compVoltage * compVoltage
               - 255.86f * compVoltage * compVoltage
               + 857.39f * compVoltage) * 0.5f * TDS_CALIBRATION;

  return (tds < 0.0f) ? 0.0f : tds;
}

float readLiveTurbidity() {
  float voltage = readAnalogVoltage(TURBIDITY_PIN, 16);

  // Example linear mapping for 0-4.2V-scaled analog turbidity modules (NTU)
  // Calibrate against clean water & known NTU standards for your sensor.
  float ntu = -1120.4f * (voltage * voltage) + 5742.3f * voltage - 4352.9f;
  if (ntu < 0.0f) ntu = 0.0f;
  if (ntu > 3000.0f) ntu = 3000.0f;
  return ntu;
}

float readLivePressureHpa(bool &ok) {
  if (!bmpAvailable) {
    ok = false;
    return NAN;
  }
  float hpa = bmp.readPressure() / 100.0f;
  if (isnan(hpa) || hpa <= 0.0f) {
    ok = false;
    return NAN;
  }
  ok = true;
  return hpa;
}

// ---------------- SETUP ----------------

void setup() {
  Serial.begin(115200);

  pinMode(TRIG_A, OUTPUT);
  pinMode(ECHO_A, INPUT);

  pinMode(TRIG_B, OUTPUT);
  pinMode(ECHO_B, INPUT);

  digitalWrite(TRIG_A, LOW);
  digitalWrite(TRIG_B, LOW);

  analogReadResolution(12);
  analogSetPinAttenuation(TDS_PIN, ADC_11db);
  analogSetPinAttenuation(TURBIDITY_PIN, ADC_11db);

  Wire.begin(I2C_SDA, I2C_SCL);
  bmpAvailable = bmp.begin(BMP280_ADDR);
  if (!bmpAvailable) {
    bmpAvailable = bmp.begin(0x77);
  }

  dht.begin();

  Serial.println("\nJalaRakshak Starting...");
  Serial.println(bmpAvailable ? "BMP280 pressure sensor ready." : "BMP280 not detected!");

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  Serial.print("Connecting to Wi-Fi");

  int attempts = 0;

  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWi-Fi connected!");
    Serial.print("ESP32 IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nWi-Fi connection failed!");
  }
}

// ---------------- MAIN LOOP ----------------

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Wi-Fi disconnected. Reconnecting...");
    WiFi.reconnect();
    delay(2000);
    return;
  }

  // Read Station A
  float distanceA = readDistance(TRIG_A, ECHO_A);

  // Gap to reduce ultrasonic cross-talk
  delay(100);

  // Read Station B
  float distanceB = readDistance(TRIG_B, ECHO_B);

  float waterLevelA = calculateWaterLevel(distanceA, DEPTH_A);
  float waterLevelB = calculateWaterLevel(distanceB, DEPTH_B);

  // Read shared DHT22 ONCE
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();
  float tempForComp = isnan(temperature) ? 25.0f : temperature;

  // Read live sensors
  float tds = readLiveTDS(tempForComp);
  float turbidity = readLiveTurbidity();
  bool pressureOk = false;
  float pressure = readLivePressureHpa(pressureOk);

  // ---------------- SERIAL MONITOR ----------------

  Serial.println("\n========== JALARAKSHAK ==========");

  Serial.println("\nMONITORING STATION A");
  Serial.print("Raw Distance: ");
  Serial.print(distanceA, 2);
  Serial.println(" cm");
  Serial.print("Water Level: ");
  Serial.println(waterLevelA, 2);

  Serial.println("\nMONITORING STATION B");
  Serial.print("Raw Distance: ");
  Serial.print(distanceB, 2);
  Serial.println(" cm");
  Serial.print("Water Level: ");
  Serial.println(waterLevelB, 2);

  Serial.println("\nSHARED ENVIRONMENT READINGS");
  if (!isnan(temperature)) {
    Serial.print("Temperature: ");
    Serial.println(temperature);
  } else {
    Serial.println("Temperature unavailable");
  }

  if (!isnan(humidity)) {
    Serial.print("Humidity: ");
    Serial.println(humidity);
  } else {
    Serial.println("Humidity unavailable");
  }

  Serial.println("\nLIVE WATER & PRESSURE READINGS");
  Serial.print("TDS: ");
  Serial.print(tds, 1);
  Serial.println(" ppm");

  Serial.print("Turbidity: ");
  Serial.print(turbidity, 1);
  Serial.println(" NTU");

  if (pressureOk) {
    Serial.print("Pressure: ");
    Serial.print(pressure, 1);
    Serial.println(" hPa");
  } else {
    Serial.println("Pressure unavailable");
  }

  // ---------------- JSON PAYLOAD ----------------

  String payload = "{";
  payload += "\"deviceId\":\"ESP32-01\"";

  payload += ",\"stationA_DistanceCm\":";
  payload += (distanceA >= 0) ? String(distanceA, 2) : "null";

  payload += ",\"stationB_DistanceCm\":";
  payload += (distanceB >= 0) ? String(distanceB, 2) : "null";

  payload += ",\"stationA_WaterLevelCm\":";
  payload += (waterLevelA >= 0) ? String(waterLevelA, 2) : "null";

  payload += ",\"stationB_WaterLevelCm\":";
  payload += (waterLevelB >= 0) ? String(waterLevelB, 2) : "null";

  if (!isnan(temperature)) {
    payload += ",\"temperatureC\":";
    payload += String(temperature, 2);
  }

  if (!isnan(humidity)) {
    payload += ",\"humidityPct\":";
    payload += String(humidity, 2);
  }

  payload += ",\"tdsPpm\":";
  payload += String(tds, 1);

  payload += ",\"turbidityNtu\":";
  payload += String(turbidity, 1);

  payload += ",\"pressureHpa\":";
  payload += pressureOk ? String(pressure, 1) : "null";

  payload += ",\"tdsSource\":\"LIVE\"";
  payload += ",\"turbiditySource\":\"LIVE\"";
  payload += ",\"pressureSource\":\"LIVE\"";

  payload += "}";

  // ---------------- SEND TO BACKEND ----------------

  HTTPClient http;

  http.begin(serverURL);
  http.addHeader("Content-Type", "application/json");

  int responseCode = http.POST(payload);

  Serial.println("\nSending data to backend...");
  Serial.print("Payload: ");
  Serial.println(payload);
  Serial.print("HTTP Response: ");
  Serial.println(responseCode);

  if (responseCode > 0) {
    Serial.println(http.getString());
  } else {
    Serial.println("Backend connection failed!");
  }

  http.end();

  Serial.println("=================================");

  delay(5000);
}