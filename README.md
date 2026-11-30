# 🛺 Saathi — Hands-Free Voice Co-pilot for Indian Drivers

**Saathi** is a mobile-first PWA that acts as a hands-free, voice-first driving assistant for Indian delivery riders, cab drivers, auto-rickshaw drivers, and bike-taxi drivers.

It runs alongside navigation and ride/delivery apps, announcing new requests, turn-by-turn directions, hazards, customer messages, and cancellations — all through voice so the driver never needs to look at the screen.

---

## 🚀 Quick Start (Docker)

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/saathi.git
cd saathi

# Start with Docker Compose (one command)
docker-compose up --build

# Open in browser
# http://localhost:3000
```

That's it. No API keys needed. The app uses the **Web Speech API** built into Chrome/Edge.

---

## 🎯 Features

| Feature | Description |
|---|---|
| **Voice-first interaction** | All information is spoken aloud. Driver responds with "haan/nahi". |
| **Multi-language** | Hindi, English, Tamil — with Hinglish/code-switching support. |
| **Simulator panel** | Hidden tester panel to fire events: new orders, cancellations, hazards, turns, arrivals, customer messages, low network. |
| **Priority queue** | Hazard > Cancellation > New Request > Customer Message > Navigation. |
| **Speed-gated alerts** | Customer messages held above 40 km/h, delivered when speed drops. |
| **Confidence-based confirmation** | Low-confidence voice commands get a read-back before executing. |
| **Undo support** | Say "galat" within 10s to undo the last action. |
| **PWA / Offline** | Installable as an app. Wake word, yes/no, and repeat work offline. |
| **No API keys** | Uses browser-native Web Speech API. Zero external dependencies. |

---

## 🗣️ Voice Flow

1. **Setup** (one time, parked): Choose language, name, vehicle, platforms.
2. **Wake**: Say "Saathi" or tap the mic button.
3. **Start shift**: "Saathi, duty shuru karo."
4. **New request**: Chime → details announced → "Lena hai?" → "Haan" / "Nahi"
5. **Navigation**: "200 metre baad left, petrol pump ke paas."
6. **Hazard**: "Saavdhaan. 300 metre aage barricade."
7. **Arrival**: "Pickup pahunch gaye. Order number 4-5-2-1."
8. **Customer message**: Read aloud → "Jawab dena hai?" → Voice reply → Confirm → Send.
9. **Cancellation**: Interrupts → "Order cancel ho gaya."
10. **Anytime**: "kitna door hai", "aaj kitna kamaya", "chup" (mute 10 min).
11. **End shift**: "Duty band karo." → Day summary.

---

## 🧪 Simulator Panel

Tap the ⚙️ icon (bottom-right) to open the simulator:

- **Speed slider**: Simulates vehicle speed (0–80 km/h)
- **Event buttons**: New Request, Cancellation, Customer Message, Hazard, Turn, Arrival, Low Network
- **Custom request builder**: Set platform, restaurant, pickup/drop areas, earnings
- **Confidence display**: Shows speech recognition confidence
- **Event log**: Timestamped log of all events

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML/CSS/JavaScript (no framework)
- **Speech**: Web Speech API (SpeechRecognition + SpeechSynthesis)
- **Audio**: Web Audio API for notification tones
- **Styling**: CSS custom properties, mobile-first responsive
- **Fonts**: Google Noto Sans (Devanagari, Tamil)
- **PWA**: Service Worker + Web App Manifest
- **Hosting**: Nginx in Docker

---

## 📁 Project Structure

```
saathi/
├── docker-compose.yml      # One-command startup
├── Dockerfile              # Nginx-based container
├── nginx.conf              # Static file server config
├── README.md
└── public/
    ├── index.html           # Main HTML (setup + driver screen + simulator)
    ├── manifest.json        # PWA manifest
    ├── sw.js                # Service worker for offline
    ├── css/
    │   └── style.css        # Mobile-first styles (~300 lines)
    └── js/
        ├── i18n.js          # Translations: Hindi, English, Tamil (~200 lines)
        ├── voice.js         # Speech engine: TTS, STT, tones (~220 lines)
        └── app.js           # Main controller: state, events, UI (~550 lines)
```

---

## 🌐 Browser Support

Best experience on **Google Chrome** or **Microsoft Edge** (mobile or desktop).  
Web Speech API is required for voice features.

---

## 📋 Requirements Checklist

- [x] No API keys needed to run
- [x] Docker Compose for one-command start
- [x] 300+ lines of original code
- [x] Full voice flow (steps 3–11) works via simulator
- [x] Multi-language support (Hindi, English, Tamil)
- [x] Hidden simulator panel for testers
- [x] Priority queue with speed gating
- [x] Confidence-based confirmation
- [x] Undo support ("galat")
- [x] PWA installable with offline support

---

## 👤 Author

Built for **HackOS by Scaler** — Whispr Track (Voice-first products).

---

## 📄 License

MIT
