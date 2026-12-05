# ParkVaani — Parking Slot & Vehicle Entry Voice Agent

**ParkVaani** is a full-stack real-time English + Hinglish AI Voice Agent fulfilling **PS-01 · AI Voice Agent (Understand · Act · Verify · Recover · Improve)** with a bright light/white workspace (`#F8FAFC` / `#FFFFFF` / `#0F172A` / `1px solid #E2E8F0`), a context-aware translucent-veil background photo slideshow, scannable **Digital QR Gate Pass**, real SQLite transactions, MCP tool integration, and a collapsible **Judge X-Ray & Metrics Drawer**.

---

## Directory Structure

```text
Expert-Assistant/
├── .env.example
├── README.md
├── mcp_server/
│   ├── __init__.py
│   └── server.py                   # MCP JSON-RPC 2.0 server (mcp_gate_anpr_lookup, mcp_security_dispatch)
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                 # FastAPI entrypoint + SQLite lifespan initialization
│   │   ├── core/config.py          # Config + optional Gemini / Deepgram / Cartesia / DB settings
│   │   ├── db/
│   │   │   ├── schema.sql          # accounts, slots, appointments, knowledge_base, call_turns, security_events
│   │   │   └── database.py         # Clean initial state: accounts, A1-B4 available slots, KB policies
│   │   ├── schemas/parkvaani.py
│   │   ├── pipeline/
│   │   │   ├── layer1_audio.py     # WebSocket audio/VAD & barge-in session registry
│   │   │   ├── layer2_stt.py       # STT + Hinglish/number-plate normalizer
│   │   │   ├── layer3_router.py    # Bilingual EN/Hinglish orchestrator, ownership guardrails & optional Gemini
│   │   │   ├── layer4_tools.py     # Atomic SQLite booking, KB lookup, wrong-parking, chaos & MCP bridge
│   │   │   ├── layer5_tts.py       # Streaming TTS / browser speechSynthesis
│   │   │   └── layer6_telemetry.py # Real wall-clock ms, token/char counts & Cost per Resolved Call
│   │   └── routers/parkvaani.py    # REST + WebSocket + MCP + /api/scenarios/run + /api/pass/share
│   └── tests/test_parkvaani.py     # Automated tests for empty state, 7 live experiences & all 10 scenarios
└── frontend/
    ├── public/scenes/              # 4 curated parking/entry/EV/security scenes
    ├── types/parkvaani.ts
    ├── lib/api.ts
    ├── components/parkvaani/
    │   ├── light-slideshow.tsx     # Context-aware crossfade background with light translucent veil
    │   ├── qr-gate-pass.tsx        # Digital QR Gate Pass + WhatsApp dispatch button
    │   └── judge-drawer.tsx        # Judge X-Ray & Metrics Drawer (10 Scenarios, Chaos, MCP, Timings)
    └── app/
        ├── globals.css
        ├── layout.tsx
        └── page.tsx                # 2-column light workspace (zero semicircles/orbs/dummy data)
```

---

## Running Locally

### 1. Start Backend (Port `8000`)
```powershell
cd "c:\Users\Purva Gaonkar\Desktop\ZeroToHero\zerotohero\Expert-Assistant\backend"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Start Frontend (Port `3000`)
```powershell
cd "c:\Users\Purva Gaonkar\Desktop\ZeroToHero\zerotohero\Expert-Assistant\frontend"
npm run dev
```
Open **http://localhost:3000** in Chrome or Edge.

### 3. Run Automated Verification Tests
```powershell
cd "c:\Users\Purva Gaonkar\Desktop\ZeroToHero\zerotohero\Expert-Assistant"
backend\.venv\Scripts\python.exe backend\tests\test_parkvaani.py
```
