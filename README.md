# ❤️ LifeRhythm – Smart Heart Rate Monitoring System

LifeRhythm is a wearable heart rate monitoring system designed to detect abnormal pulse conditions such as bradycardia in real time. The system uses an ESP32 microcontroller and a MAX30102 pulse sensor to continuously measure heart rate and blood oxygen levels (SpO₂) and transmit the data wirelessly to a mobile application.

The mobile application provides live heart rate visualization and generates instant alerts through visual, audio, and vibration notifications when abnormal conditions are detected. This helps reduce delayed response during emergencies and promotes proactive health monitoring.

The system is designed to be compact, rechargeable, and suitable for everyday use. It also provides a foundation for future enhancements such as cloud connectivity, remote monitoring, and healthcare integration.

---

## 📸 Project Preview

### 🔌 Circuit Diagram

![Circuit Diagram](assets/Pulse Monitoring Connections.png)

### 🛠️ Hardware Prototype

![Prototype](assets/prototype.png)

### 📱 Mobile Application

#### Main Dashboard

![App Screen 1](assets/app image 1.png)

#### Live Monitoring

![App Screen 2](assets/app image 2.png)

#### Additional Features

![App Screen 3](assets/app image 3.png)

![App Screen 4](assets/app image 4.png)

### ⚠️ Abnormal Condition Detection

![Abnormal Condition](assets/app abnormal condition.png)

### 🔗 Device Connectivity

![Connectivity](assets/app connectivity.png)

---

## 🚀 Features

* Real-time heart rate monitoring
* SpO₂ (Blood Oxygen) measurement
* Bluetooth Low Energy (BLE) connectivity
* WiFi and WebSocket communication
* OLED display for local monitoring
* Mobile application for live visualization
* Audio, visual, and vibration alerts
* AI-powered health insights using Gemini API
* Rechargeable battery-powered operation

---

## 🧠 System Architecture

MAX30102 Sensor → ESP32 Controller → OLED Display

ESP32 → BLE → Mobile Application

ESP32 → WiFi/WebSocket → Mobile Application

Mobile Application → AI Analysis → User Insights

---

## 🛠️ Hardware Components

* ESP32 Development Board
* MAX30102 Pulse Oximeter and Heart Rate Sensor
* SSD1306 OLED Display
* TP4056 Charging Module
* Li-Po Battery
* Voltage Regulation Circuit
* Breadboard and Jumper Wires

---

## 💻 Software Stack

### Frontend

* React
* TypeScript
* Vite
* Capacitor

### Mobile Platform

* Android
* Java

### Embedded System

* Arduino Framework
* ESP32 Libraries
* MAX30102 Sensor Libraries

### Communication

* Bluetooth Low Energy (BLE)
* WiFi
* WebSockets

### AI Integration

* Gemini API

---

## 📁 Project Structure

```text
arduino/       ESP32 firmware
assets/        Project images and diagrams
components/    React UI components
services/      Bluetooth, WiFi and AI services
android/       Android project files
```

---

## 🔧 Arduino Firmware

The ESP32 firmware is available in:

```text
arduino/esp32_health_monitor.ino
```

The firmware performs:

* Heart rate detection
* SpO₂ calculation
* Sensor data processing
* OLED display updates
* BLE communication
* WiFi/WebSocket communication
* Finger detection and error handling

---

## ⚙️ Setup

### 1. Clone the Repository

```bash
git clone https://github.com/nishanth1707/LifeRhythm.git
cd LifeRhythmApp
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Gemini API

Create a `.env.local` file in the project root:

```env
VITE_GEMINI_API_KEY=your_api_key_here
```

### 4. Run the Web Application

```bash
npm run dev
```

This starts the development server and opens the application in your browser.

---

## 📱 Running on Android

Capacitor is already configured for Android deployment.

### Build the Web Application

```bash
npm run build
```

### Sync Capacitor

```bash
npx cap sync android
```

### Open Android Studio

```bash
npx cap open android
```

Run the project from Android Studio on a physical device or emulator.

---

## 🔮 Future Enhancements

* Cloud database integration
* Doctor dashboard and remote monitoring
* Historical health analytics
* SMS and emergency contact notifications
* Wearable PCB implementation
* Cross-platform mobile support

---

## 📌 Project Status

✅ Hardware prototype completed

✅ ESP32 firmware implemented

✅ Mobile application developed

✅ BLE communication working

✅ WiFi/WebSocket communication working

✅ Real-time monitoring functional

✅ AI integration implemented

---

## 👨‍💻 Author

**Nishanth M**

Electronics and Instrumentation Engineering

LifeRhythm was developed as a wearable IoT-based healthcare monitoring solution focused on improving accessibility and real-time heart health awareness.
