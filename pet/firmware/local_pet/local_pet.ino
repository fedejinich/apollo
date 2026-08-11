// Local Pet display firmware for ESP32-2424S012C-I (ESP32-C3).
//
// Hardware initialization and pin assignments are derived from the MIT-licensed
// RoundWatch project by AlphaMeep: https://github.com/AlphaMeep/RoundWatch
// This firmware contains no cloud, Wi-Fi, Bluetooth, microphone, or audio code.

#include <Arduino.h>
#include <Arduino_GFX_Library.h>
#include <math.h>

namespace {
constexpr int kWidth = 240;
constexpr int kHeight = 240;
constexpr int kCenter = 120;

constexpr int kDisplayClock = 6;
constexpr int kDisplayData = 7;
constexpr int kDisplayDc = 2;
constexpr int kDisplayCs = 10;
constexpr int kBacklight = 3;
constexpr int kSideButton = 8;

constexpr uint32_t kFrameIntervalMs = 50;
constexpr uint32_t kDemoMoodDurationMs = 7000;
constexpr size_t kSerialLineCapacity = 192;

enum class Mood : uint8_t {
    kCalm,
    kAttentive,
    kCurious,
    kBusy,
    kSaturated,
    kFocused,
    kCelebrating,
    kSleeping,
};

struct Scene {
    Mood mood;
    const char* name;
    uint8_t red;
    uint8_t green;
    uint8_t blue;
    float intensity;
    uint32_t cadenceMs;
};

constexpr Scene kDemoScenes[] = {
    {Mood::kCalm, "calm", 0x61, 0xe6, 0xce, 0.08f, 5200},
    {Mood::kAttentive, "attentive", 0x5c, 0xb8, 0xff, 0.28f, 4200},
    {Mood::kCurious, "curious", 0xa7, 0x8b, 0xfa, 0.36f, 2800},
    {Mood::kBusy, "busy", 0xff, 0xc5, 0x6d, 0.58f, 2400},
    {Mood::kSaturated, "saturated", 0xff, 0x7b, 0x78, 0.92f, 1800},
    {Mood::kFocused, "focused", 0x73, 0xa8, 0xff, 0.40f, 6000},
    {Mood::kCelebrating, "celebrating", 0x8a, 0xe0, 0x8e, 0.22f, 1600},
    {Mood::kSleeping, "sleeping", 0x80, 0x94, 0x92, 0.03f, 8000},
};
constexpr size_t kSceneCount = sizeof(kDemoScenes) / sizeof(kDemoScenes[0]);

Arduino_DataBus* displayBus =
    new Arduino_ESP32SPI(kDisplayDc, kDisplayCs, kDisplayClock, kDisplayData, GFX_NOT_DEFINED);
Arduino_GC9A01* display = new Arduino_GC9A01(displayBus, GFX_NOT_DEFINED, 0, true);
Arduino_Canvas_Indexed* canvas = new Arduino_Canvas_Indexed(kWidth, kHeight, display);
Arduino_GFX* graphics = canvas;
bool canvasReady = true;

Scene activeScene = kDemoScenes[0];
size_t demoSceneIndex = 0;
bool demoMode = true;
uint32_t sceneStartedAtMs = 0;
uint32_t lastFrameAtMs = 0;
char serialLine[kSerialLineCapacity] = {};
size_t serialLineLength = 0;

uint16_t rgb565(uint8_t red, uint8_t green, uint8_t blue) {
    return graphics->color565(red, green, blue);
}

uint16_t scaledSceneColor(float scale) {
    scale = constrain(scale, 0.0f, 1.0f);
    // Quantization keeps the indexed framebuffer palette bounded over time.
    const uint8_t level = static_cast<uint8_t>(roundf(scale * 7.0f));
    const float quantized = level / 7.0f;
    return rgb565(static_cast<uint8_t>(activeScene.red * quantized),
                  static_cast<uint8_t>(activeScene.green * quantized),
                  static_cast<uint8_t>(activeScene.blue * quantized));
}

void setBacklight(uint8_t percent) { ledcWrite(kBacklight, map(percent, 0, 100, 0, 255)); }

void drawThickCircle(int radius, int thickness, uint16_t color) {
    for (int offset = 0; offset < thickness; ++offset) {
        graphics->drawCircle(kCenter, kCenter, radius - offset, color);
    }
}

void drawEye(int centerX, int centerY, int width, int height, uint16_t color) {
    graphics->fillEllipse(centerX, centerY, width / 2, height / 2, color);
}

void drawSmile(uint16_t color, bool frown = false, int width = 38) {
    const int halfWidth = width / 2;
    for (int x = -halfWidth; x <= halfWidth; ++x) {
        const float normalized = static_cast<float>(x) / halfWidth;
        const int curve = static_cast<int>((1.0f - normalized * normalized) * 7.0f);
        const int y = frown ? 157 - curve : 146 + curve;
        graphics->fillCircle(kCenter + x, y, 1, color);
    }
}

void drawFace(uint32_t nowMs, uint16_t color) {
    const float blinkPhase = fmodf(nowMs / 1000.0f, 6.8f);
    const bool blinking = blinkPhase > 6.42f && blinkPhase < 6.58f;
    int eyeWidth = 16;
    int eyeHeight = blinking ? 3 : 30;
    int eyeGap = 58;
    int eyeY = 106;
    int gazeOffset = 0;

    if (activeScene.mood == Mood::kCurious) {
        gazeOffset = static_cast<int>(sinf(nowMs / 700.0f) * 5.0f);
    } else if (activeScene.mood == Mood::kBusy) {
        eyeGap = 52;
        eyeHeight = blinking ? 3 : 27;
    } else if (activeScene.mood == Mood::kFocused) {
        eyeWidth = 24;
        eyeHeight = 6;
    } else if (activeScene.mood == Mood::kCelebrating) {
        eyeWidth = 22;
        eyeHeight = 12;
    } else if (activeScene.mood == Mood::kSleeping) {
        eyeWidth = 26;
        eyeHeight = 3;
        eyeY = 109;
    }

    drawEye(kCenter - eyeGap / 2 + gazeOffset, eyeY, eyeWidth, eyeHeight, color);
    drawEye(kCenter + eyeGap / 2 + gazeOffset, eyeY, eyeWidth, eyeHeight, color);

    if (activeScene.mood == Mood::kSaturated) {
        graphics->drawLine(62, 88, 87, 94, color);
        graphics->drawLine(153, 94, 178, 88, color);
        drawSmile(color, true);
    } else if (activeScene.mood == Mood::kFocused) {
        graphics->drawLine(64, 88, 87, 84, color);
        graphics->drawLine(153, 84, 176, 88, color);
        drawSmile(color, false, 24);
    } else if (activeScene.mood == Mood::kSleeping) {
        drawSmile(color, false, 20);
    } else {
        drawSmile(color);
    }
}

void renderFrame(uint32_t nowMs) {
    graphics->fillScreen(rgb565(2, 9, 9));

    const float cadence = max(1000.0f, static_cast<float>(activeScene.cadenceMs));
    const float wave = (sinf(nowMs * TWO_PI / cadence) + 1.0f) * 0.5f;
    const float brightness = 0.72f + wave * 0.28f;
    const uint16_t faceColor = scaledSceneColor(brightness);
    const uint16_t dimColor = scaledSceneColor(0.18f + activeScene.intensity * 0.20f);
    const int breathingOffset = static_cast<int>(wave * 3.0f);

    drawThickCircle(116, 3 + static_cast<int>(activeScene.intensity * 3.0f), faceColor);
    drawThickCircle(101 + breathingOffset, 1, dimColor);

    if (activeScene.mood == Mood::kCurious) {
        const float eventProgress = fmodf((nowMs - sceneStartedAtMs) / 1200.0f, 1.0f);
        const int radius = 73 + static_cast<int>(eventProgress * 24.0f);
        drawThickCircle(radius, 2, scaledSceneColor(1.0f - eventProgress));
    }

    drawFace(nowMs, faceColor);

    if (canvasReady) {
        canvas->flush();
    }
}

const Scene* findScene(const char* moodName) {
    for (size_t index = 0; index < kSceneCount; ++index) {
        if (strcmp(kDemoScenes[index].name, moodName) == 0) {
            return &kDemoScenes[index];
        }
    }
    return nullptr;
}

bool extractJsonString(const char* input, const char* key, char* output, size_t outputCapacity) {
    char needle[32];
    snprintf(needle, sizeof(needle), "\"%s\":\"", key);
    const char* valueStart = strstr(input, needle);
    if (valueStart == nullptr)
        return false;
    valueStart += strlen(needle);
    const char* valueEnd = strchr(valueStart, '"');
    if (valueEnd == nullptr)
        return false;
    const size_t length = min(static_cast<size_t>(valueEnd - valueStart), outputCapacity - 1);
    memcpy(output, valueStart, length);
    output[length] = '\0';
    return true;
}

bool extractJsonNumber(const char* input, const char* key, float* output) {
    char needle[32];
    snprintf(needle, sizeof(needle), "\"%s\":", key);
    const char* valueStart = strstr(input, needle);
    if (valueStart == nullptr)
        return false;
    valueStart += strlen(needle);
    char* valueEnd = nullptr;
    const float value = strtof(valueStart, &valueEnd);
    if (valueEnd == valueStart)
        return false;
    *output = value;
    return true;
}

void applySceneCommand(const char* command) {
    char moodName[24] = {};
    if (command[0] == '{') {
        if (!extractJsonString(command, "mood", moodName, sizeof(moodName))) {
            Serial.println("ERR missing mood");
            return;
        }
    } else {
        strlcpy(moodName, command, sizeof(moodName));
    }

    const Scene* selected = findScene(moodName);
    if (selected == nullptr) {
        Serial.printf("ERR unknown mood: %s\n", moodName);
        return;
    }

    activeScene = *selected;
    float value = 0.0f;
    if (command[0] == '{' && extractJsonNumber(command, "intensity", &value)) {
        activeScene.intensity = constrain(value, 0.0f, 1.0f);
    }
    if (command[0] == '{' && extractJsonNumber(command, "cadenceMs", &value)) {
        activeScene.cadenceMs = constrain(static_cast<uint32_t>(value), 1000U, 10000U);
    }

    demoMode = false;
    sceneStartedAtMs = millis();
    Serial.printf("OK mood=%s intensity=%.2f cadenceMs=%lu\n", activeScene.name,
                  activeScene.intensity, static_cast<unsigned long>(activeScene.cadenceMs));
}

void pollSerial() {
    while (Serial.available() > 0) {
        const char character = static_cast<char>(Serial.read());
        if (character == '\n' || character == '\r') {
            if (serialLineLength > 0) {
                serialLine[serialLineLength] = '\0';
                applySceneCommand(serialLine);
                serialLineLength = 0;
            }
            continue;
        }
        if (serialLineLength < kSerialLineCapacity - 1) {
            serialLine[serialLineLength++] = character;
        } else {
            serialLineLength = 0;
            Serial.println("ERR command too long");
        }
    }
}

void advanceDemoScene() {
    demoSceneIndex = (demoSceneIndex + 1) % kSceneCount;
    activeScene = kDemoScenes[demoSceneIndex];
    sceneStartedAtMs = millis();
    Serial.printf("DEMO mood=%s\n", activeScene.name);
}

void pollButton() {
    static bool previousPressed = false;
    static uint32_t lastChangeAtMs = 0;
    const bool pressed = digitalRead(kSideButton) == LOW;
    if (pressed != previousPressed && millis() - lastChangeAtMs > 35) {
        previousPressed = pressed;
        lastChangeAtMs = millis();
        if (pressed) {
            demoMode = true;
            advanceDemoScene();
        }
    }
}
}  // namespace

void setup() {
    Serial.begin(115200);
    pinMode(kSideButton, INPUT_PULLUP);
    ledcAttach(kBacklight, 5000, 8);
    setBacklight(82);

    if (!canvas->begin(GFX_NOT_DEFINED)) {
        canvasReady = false;
        graphics = display;
        display->begin();
        graphics->fillScreen(rgb565(255, 0, 0));
        graphics->setTextColor(rgb565(255, 255, 255));
        graphics->setTextSize(1);
        graphics->setCursor(32, 116);
        graphics->print("FRAMEBUFFER ERROR");
        delay(1500);
    }

    sceneStartedAtMs = millis();
    renderFrame(sceneStartedAtMs);
    Serial.println("Local Pet ready; send a mood name or one JSON scene per line.");
}

void loop() {
    const uint32_t nowMs = millis();
    pollSerial();
    pollButton();

    if (demoMode && nowMs - sceneStartedAtMs >= kDemoMoodDurationMs) {
        advanceDemoScene();
    }
    if (nowMs - lastFrameAtMs >= kFrameIntervalMs) {
        lastFrameAtMs = nowMs;
        renderFrame(nowMs);
    }
    delay(1);
}
