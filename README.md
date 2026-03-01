<br># <img src="apps/web/public/assets/mistral-m-rainbow.svg" height="28" alt="Mistral"> MERIDIAN — AI Decision Intelligence

> **Three minds. One decision. Zero bias.**
>
> Ask any question. MERIDIAN deploys three AI agents — each with a distinct voice and perspective — to research, challenge, and deliver a clear verdict in real time.

<br>

<p align="center">
  <img src="apps/web/public/assets/mistral-logo.svg" height="20" alt="Powered by Mistral AI">&nbsp;&nbsp;
  <strong>Powered by Mistral AI</strong> &nbsp;×&nbsp; <strong>ElevenLabs</strong>
</p>

---

## 🎯 What It Does

You type a decision — *"Should I invest in Palantir?"* or *"Should we migrate from AWS to GCP?"* — and MERIDIAN launches a **multi-agent debate**:

| Agent | Role | Voice | Model |
|-------|------|-------|-------|
| <img src="apps/web/public/assets/saba.png" height="28"> **SABA** | Research Agent — finds facts, data, and evidence **for** the decision | George (authoritative male) | `mistral-small-latest` + web search |
| <img src="apps/web/public/assets/mamba.png" height="28"> **Mamba** | Counterpoint Agent — finds risks, red flags, and arguments **against** | Lily (elegant British female) | `mistral-small-latest` + web search |
| <img src="apps/web/public/assets/magistral.png" height="28"> **Magistral** | Verdict Agent — weighs both sides and delivers a clear **YES / NO / CONDITIONAL** | Adam (calm, decisive male) | `mistral-large-latest` |

Each agent **speaks aloud** with a unique ElevenLabs voice, introduces itself by name, and presents findings in real time via Server-Sent Events. After the verdict, you can **chat directly with any agent** to ask follow-up questions or **challenge the verdict** with new context.

---

## 🏗️ Architecture

```
User Query: "Should I invest in Palantir?"
                    │
     ┌──────────────┼──────────────┐
     ▼                             ▼
┌─────────────┐           ┌──────────────┐
│ 🔵 SABA      │           │ 🟡 Mamba      │
│ Research     │  parallel │ Counterpoint  │
│ (web search) │           │ (web search)  │
└──────┬──────┘           └──────┬───────┘
       │    spoken findings       │
       │    streamed via SSE      │
       └──────────┬───────────────┘
                  ▼
         ┌────────────────┐
         │ 🟢 Magistral    │
         │ Verdict Agent   │
         │ (mistral-large) │
         └────────┬───────┘
                  ▼
    ┌──────────────────────────┐
    │  📋 Decision Report       │
    │  🔊 Voice Briefing (TTS)  │
    │  💬 Agent Chat (follow-up)│
    └──────────────────────────┘
```

### Key Design Decisions

- **Custom agent framework** — no LangChain, no CrewAI. A clean `BaseAgent` abstract class with structured JSON output, web search integration, and SSE event streaming.
- **Mistral model split** — `mistral-small-latest` for fast parallel collection with web search; `mistral-large-latest` for the verdict where reasoning depth matters.
- **Per-agent ElevenLabs voices** — each agent has a distinct voice ID and introduces itself on first speech. A global `AudioManager` singleton prevents overlapping audio.
- **Security guardrails** — the agent chat endpoint includes prompt injection detection, input sanitization, rate limiting, and character-locked agent personas.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React + Vite + TypeScript |
| **Backend** | NestJS + TypeScript |
| **AI Models** | Mistral Small 3 (collection) + Mistral Large 3 (reasoning) |
| **Web Search** | Mistral built-in `web_search` tool connector |
| **Voice** | ElevenLabs TTS — `eleven_flash_v2_5` with per-agent voice selection |
| **Streaming** | Server-Sent Events (SSE) for real-time agent activity |
| **Monorepo** | Bun workspaces (`apps/api`, `apps/web`, `packages/shared`) |
| **Visuals** | WebGL shader orb (OGL), CSS design system with dark/light mode |

---

## 🚀 Run Locally

### Prerequisites

- [Bun](https://bun.sh/) (or Node.js 18+)
- A [Mistral AI](https://console.mistral.ai/) API key
- An [ElevenLabs](https://elevenlabs.io/) API key (for voice features)

### Setup

```bash
# Clone the repo
git clone https://github.com/axroux/meridian.git
cd meridian

# Install dependencies
bun install

# Configure environment
cp .env.example .env
# Edit .env and add your API keys:
#   MISTRAL_API_KEY=your_mistral_key
#   ELEVENLABS_API_KEY=your_elevenlabs_key

# Start both frontend and backend
bun run dev
```

The frontend runs at **http://localhost:5173** and the API at **http://localhost:3001**.

### Required API Keys

| Key | Where to get it | Used for |
|-----|----------------|----------|
| `MISTRAL_API_KEY` | [console.mistral.ai](https://console.mistral.ai/) | All agent reasoning + web search |
| `ELEVENLABS_API_KEY` | [elevenlabs.io](https://elevenlabs.io/) | Per-agent voice narration (TTS) |

---

## ✨ Features

### 🔍 Real-Time Agent Dashboard
Watch SABA and Mamba research in parallel via SSE streaming. Agent cards show live status (working → complete), finding counts, and headlines.

### 🔊 Voice-First Intelligence
Each agent speaks its findings aloud with a unique ElevenLabs voice. The verdict agent delivers a spoken summary you can listen to while reading the report.

### 💬 Agent Chat
Click any agent card to open a conversation panel. Chat directly with SABA, Mamba, or Magistral about their findings. Features prompt injection detection and rate limiting.

### ⚡ Challenge the Verdict
Disagree with Magistral's verdict? Use the challenge input to push back with new context — the entire pipeline re-runs with your counterargument included.

### 🌗 Dark / Light Mode
Full theme support with a 700-line CSS design system, WebGL animated orb, and responsive layout.

### 📊 Confidence Gauge
Visual confidence meter on the verdict showing how strongly the evidence supports the decision (0-100%).

---

## 📁 Project Structure

```
meridian/
├── apps/
│   ├── api/                    # NestJS backend
│   │   └── src/
│   │       ├── agents/         # BaseAgent + 3 specialized agents
│   │       ├── investigation/  # Orchestrator + SSE controller
│   │       ├── chat/           # Agent chat with guardrails
│   │       ├── voice/          # ElevenLabs TTS controller
│   │       └── mistral/        # Mistral API service wrapper
│   └── web/                    # React + Vite frontend
│       └── src/
│           ├── components/     # 9 UI components
│           ├── hooks/          # useInvestigation SSE hook
│           └── lib/            # AudioManager singleton
├── packages/
│   └── shared/                 # Shared TypeScript types
├── .env.example                # Required environment variables
└── package.json                # Bun workspace root
```

---

## 🎯 Hackathon Context

Built for the **Mistral Worldwide Hackathon** (Feb 28 – Mar 1, 2026) — Online Track, "Anything Goes" category.

### Mistral API Usage
| Feature | Mistral Capability |
|---------|-------------------|
| Agent reasoning | `chat.complete()` with JSON structured output |
| Web search | Built-in `web_search` tool connector via REST API |
| Model selection | Large 3 for reasoning, Small 3 for speed |
| Response format | `responseFormat: { type: 'json_object' }` |

---

## 👤 Team

**Vance Poitier** — Solo, Online Track

---

## 🙏 Acknowledgments

- [Mistral AI](https://mistral.ai/) — LLM models and web search
- [ElevenLabs](https://elevenlabs.io/) — Text-to-speech voices
- [NestJS](https://nestjs.com/) — Backend framework
- [Vite](https://vite.dev/) + [React](https://react.dev/) — Frontend
- [OGL](https://github.com/oframe/ogl) — WebGL shader rendering
- [Bun](https://bun.sh/) — Runtime and package manager

---

## ⚖️ License

MIT

---

<p align="center">
  <br>
  <img src="apps/web/public/assets/mistral-m-rainbow.svg" height="16" alt="Mistral">
  &nbsp;Built with Mistral AI &nbsp;×&nbsp; ElevenLabs
  <br><br>
</p>
