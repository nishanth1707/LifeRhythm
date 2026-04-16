/*
 * ESP32 Health Monitor - FINAL WORKING VERSION
 * Uses spo2_algorithm.h for reliable heart rate detection
 * 
 * Hardware: ESP32 + MAX30102 + SSD1306 OLED
 * Power: Li-Po -> TP4056 -> LDO (3.3V) -> ESP32
 * 
 * Features:
 * - Reliable heart rate detection using Maxim algorithm
 * - SpO2 measurement
 * - Bluetooth (BLE) connectivity
 * - WiFi + WebSocket connectivity
 * - OLED display
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include "MAX30105.h"
#include "spo2_algorithm.h"
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <WiFi.h>
#include <WebSocketsServer.h>

// ===== WIFI CONFIGURATION =====
const char* ssid = "****Enter your HOTSPOT NAME*****";        
const char* password = "****Enter your HOTSPOT  password****";

// ===== OLED DISPLAY SETTINGS =====
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

// ===== BLE CONFIGURATION =====
#define HEART_RATE_SERVICE_UUID        "0000180d-0000-1000-8000-00805f9b34fb"
#define HEART_RATE_MEASUREMENT_UUID    "00002a37-0000-1000-8000-00805f9b34fb"
#define BLE_DEVICE_NAME                "ESP32_HeartRate"

// ===== GLOBAL OBJECTS =====
MAX30105 particleSensor;
WebSocketsServer webSocket = WebSocketsServer(81);

// BLE Objects
BLEServer* pServer = NULL;
BLECharacteristic* pCharacteristic = NULL;
bool bleDeviceConnected = false;

// Heart rate and SpO2 buffers
uint32_t irBuffer[100];
uint32_t redBuffer[100];
int32_t spo2;
int8_t validSPO2;
int32_t heartRate;
int8_t validHeartRate;

// Moving average filter
#define FILTER_SIZE 5
int heartRateHistory[FILTER_SIZE];
int spo2History[FILTER_SIZE];
int filterIndex = 0;

// Display values
int avgHeartRate = 0;
int avgSPO2 = 0;

// ===== BLE CALLBACKS =====
class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) {
      bleDeviceConnected = true;
      Serial.println("✓ BLE Device connected!");
    };

    void onDisconnect(BLEServer* pServer) {
      bleDeviceConnected = false;
      Serial.println("✗ BLE Device disconnected");
      BLEDevice::startAdvertising();
      Serial.println("→ BLE Advertising restarted");
    }
};

// ===== WEBSOCKET CALLBACKS =====
void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t length) {
  switch(type) {
    case WStype_DISCONNECTED:
      Serial.printf("✗ WebSocket [%u] Disconnected\n", num);
      break;
    case WStype_CONNECTED:
      {
        IPAddress ip = webSocket.remoteIP(num);
        Serial.printf("✓ WebSocket [%u] Connected from %d.%d.%d.%d\n", 
                      num, ip[0], ip[1], ip[2], ip[3]);
      }
      break;
  }
}

void setup() {
  Serial.begin(115200);
  Serial.println("\n=== ESP32 Health Monitor ===");
  Serial.println("Initializing...");

  // Initialize I2C
  Wire.begin(21, 22);

  // Initialize OLED
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("✗ OLED initialization failed!");
    while (1);
  }
  Serial.println("✓ OLED initialized");
  
  display.setTextColor(WHITE);
  display.setTextSize(1);
  display.clearDisplay();
  display.setCursor(0, 0);
  display.println("Health Monitor");
  display.println("Initializing...");
  display.display();

  // Initialize MAX30102
  if (!particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("✗ MAX30102 not found!");
    display.clearDisplay();
    display.setCursor(0, 20);
    display.println("Sensor Error!");
    display.display();
    while (1);
  }
  Serial.println("✓ MAX30102 initialized");

  // Sensor optimized configuration
  particleSensor.setup(60, 4, 2, 1000, 411, 16384);
  particleSensor.setPulseAmplitudeRed(0x3F);
  particleSensor.setPulseAmplitudeIR(0x7F);
  particleSensor.setPulseAmplitudeGreen(0);

  // Init filter
  for (int i = 0; i < FILTER_SIZE; i++) {
    heartRateHistory[i] = 0;
    spo2History[i] = 0;
  }

  // WiFi
  Serial.print("→ Connecting to WiFi");
  WiFi.begin(ssid, password);
  
  int wifiAttempts = 0;
  while (WiFi.status() != WL_CONNECTED && wifiAttempts < 20) {
    delay(500);
    Serial.print(".");
    wifiAttempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✓ WiFi connected");
    Serial.print("→ IP address: ");
    Serial.println(WiFi.localIP());
    
    webSocket.begin();
    webSocket.onEvent(webSocketEvent);
    Serial.println("✓ WebSocket server started on port 81");
  } else {
    Serial.println("\n✗ WiFi connection failed - continuing without WiFi");
  }

  // BLE
  BLEDevice::init(BLE_DEVICE_NAME);
  Serial.println("✓ BLE Device initialized");
  
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());
  
  BLEService *pService = pServer->createService(HEART_RATE_SERVICE_UUID);
  
  pCharacteristic = pService->createCharacteristic(
                      HEART_RATE_MEASUREMENT_UUID,
                      BLECharacteristic::PROPERTY_READ |
                      BLECharacteristic::PROPERTY_NOTIFY
                    );
  
  pCharacteristic->addDescriptor(new BLE2902());
  pService->start();
  
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(HEART_RATE_SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06);
  pAdvertising->setMinPreferred(0x12);
  BLEDevice::startAdvertising();
  
  Serial.println("✓ BLE Heart Rate Service started");

  display.clearDisplay();
  display.setCursor(0, 0);
  display.println("Ready!");
  display.println();
  display.print("BLE: ");
  display.println(BLE_DEVICE_NAME);
  if (WiFi.status() == WL_CONNECTED) {
    display.print("WiFi: ");
    display.println(WiFi.localIP());
  }
  display.println();
  display.setTextSize(2);
  display.println("Place");
  display.println("Finger");
  display.display();
  
  delay(2000);
}

void loop() {

  if (WiFi.status() == WL_CONNECTED) {
    webSocket.loop();
  }

  // Read 100 samples
  for (int i = 0; i < 100; i++) {
    while (!particleSensor.available()) {
      particleSensor.check();
    }
    
    redBuffer[i] = particleSensor.getRed();
    irBuffer[i] = particleSensor.getIR();
    
    // Finger check
    if (irBuffer[i] < 50000) {
      display.clearDisplay();
      display.setCursor(0, 10);
      display.setTextSize(1);
      display.println("Health Monitor");
      display.println();
      display.setTextSize(2);
      display.println("No Finger");
      display.setTextSize(1);
      display.println();
      
      if (bleDeviceConnected) {
        display.println("BLE: Connected");
      }
      if (WiFi.status() == WL_CONNECTED) {
        display.print("WiFi: ");
        display.println(WiFi.localIP());
      }
      
      display.display();
      Serial.println("⏳ No finger detected");
      return;
    }
    
    particleSensor.nextSample();
  }

  // Process data
  maxim_heart_rate_and_oxygen_saturation(
    irBuffer, 100, redBuffer,
    &spo2, &validSPO2,
    &heartRate, &validHeartRate
  );

  // Moving filter
  heartRateHistory[filterIndex] = validHeartRate ? heartRate : heartRateHistory[(filterIndex + FILTER_SIZE - 1) % FILTER_SIZE];
  spo2History[filterIndex] = validSPO2 ? spo2 : spo2History[(filterIndex + FILTER_SIZE - 1) % FILTER_SIZE];
  filterIndex = (filterIndex + 1) % FILTER_SIZE;

  avgHeartRate = 0;
  avgSPO2 = 0;
  for (int i = 0; i < FILTER_SIZE; i++) {
    avgHeartRate += heartRateHistory[i];
    avgSPO2 += spo2History[i];
  }
  avgHeartRate /= FILTER_SIZE;
  avgSPO2 /= FILTER_SIZE;

  // OLED
  display.clearDisplay();
  display.setCursor(0, 10);
  display.setTextSize(1);
  display.println("Health Monitor");
  
  display.setTextSize(2);
  display.setCursor(0, 25);
  display.print("HR: ");
  display.print(validHeartRate ? avgHeartRate : 0);
  display.println();
  
  display.setCursor(0, 45);
  display.print("O2: ");
  display.print(validSPO2 ? avgSPO2 : 0);
  display.print("%");
  
  display.display();

  // BLE notify
  if (bleDeviceConnected && validHeartRate) {
    uint8_t hrData[2];
    hrData[0] = 0x00;
    hrData[1] = (uint8_t)avgHeartRate;
    pCharacteristic->setValue(hrData, 2);
    pCharacteristic->notify();
  }

  // Websocket JSON
  if (WiFi.status() == WL_CONNECTED && (validHeartRate || validSPO2)) {
    String json = "{\"bpm\":" + String(avgHeartRate) + 
                  ",\"spo2\":" + String(avgSPO2) + 
                  ",\"validHR\":" + String(validHeartRate ? "true" : "false") +
                  ",\"validSPO2\":" + String(validSPO2 ? "true" : "false") + "}";
    webSocket.broadcastTXT(json);
  }

  // Serial Debug
  Serial.print("❤ Heart Rate: ");
  Serial.print(avgHeartRate);
  Serial.print(" BPM (");
  Serial.print(validHeartRate ? "Valid" : "Invalid");
  Serial.print(") | SpO2: ");
  Serial.print(avgSPO2);
  Serial.print("% (");
  Serial.print(validSPO2 ? "Valid" : "Invalid");
  Serial.print(") | BLE: ");
  Serial.print(bleDeviceConnected ? "✓" : "✗");
  Serial.print(" | WiFi: ");
  Serial.println(WiFi.status() == WL_CONNECTED ? "✓" : "✗");
}


