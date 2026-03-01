<p align="center">
  <img src="apps/web/public/assets/mistral-m-rainbow.svg" height="40" alt="Mistral">
</p>

<h1 align="center">MERIDIAN</h1>

<p align="center">
  <strong>Three minds. One decision. Zero bias.</strong>
</p>

<p align="center">
  <em>AI Decision Intelligence Engine — powered by Mistral AI × ElevenLabs</em>
</p>

<p align="center">
  <img src="docs/demo-mobile.gif" width="280" alt="MERIDIAN Demo">
</p>

---

## The Problem

You have a decision to make. You Google it. You get 10 blue links, 3 sponsored ads, and an AI summary that agrees with whatever you searched for.

**MERIDIAN is different.** It deploys three AI agents that *argue with each other* — one researches the case **for**, one finds every reason **against**, and a third delivers an unbiased verdict. Each agent speaks with its own voice. In real time.

---

## How It Works

```
                        "Should I invest in Palantir?"
                                    │
                    ┌───────────────┼───────────────┐
                    ▼                               ▼
         ┌──────────────────┐            ┌──────────────────┐
         │  SABA             │            │  Mamba            │
         │  Research Agent   │  parallel  │  Counterpoint     │
         │  🔍 Web Search    │            │  ⚠️ Devil's       │
         │  📊 Facts & Data  │            │    Advocate       │
         └────────┬─────────┘            └────────┬─────────┘
                  │        spoken findings         │
                  │        streamed via SSE         │
                  └───────────┬────────────────────┘
                              ▼
                   ┌──────────────────┐
                   │  Magistral       │
                   │  Verdict Agent   │
                   │  ⚖️ YES / NO /   │
                   │    CONDITIONAL   │
                   └────────┬─────────┘
                            ▼
              ┌──────────────────────────┐
              │  📋 Decision Report       │
              │  🔊 Voice Briefing        │
              │  💬 Challenge & Chat      │
              └──────────────────────────┘
```

---

## Meet the Agents

<table>
<tr>
<td width="80" align="center"><img src="apps/web/public/assets/saba.png" height="48"><br><strong>SABA</strong></td>
<td><strong>Research Agent</strong> — Hits the web with Mistral's live search connector. Finds real facts, real data, real sources to build the strongest case <strong>for</strong> your decision. Speaks with a deep, authoritative voice (ElevenLabs: George).<br><code>mistral-small-latest</code> + <code>web_search</code></td>
</tr>
<tr>
<td width="80" align="center"><img src="apps/web/public/assets/mamba.png" height="48"><br><strong>Mamba</strong></td>
<td><strong>Counterpoint Agent</strong> — The devil's advocate. Searches for risks, red flags, failures, and alternatives you haven't considered. Delivers uncomfortable truths with an elegant British accent (ElevenLabs: Lily).<br><code>mistral-small-latest</code> + <code>web_search</code></td>
</tr>
<tr>
<td width="80" align="center"><img src="apps/web/public/assets/magistral.png" height="48"><br><strong>Magistral</strong></td>
<td><strong>Verdict Agent</strong> — Weighs both sides with Mistral Large's deep reasoning. Delivers a clear <strong>YES</strong>, <strong>NO</strong>, or <strong>CONDITIONAL</strong> verdict with a confidence score and next steps. Speaks with calm authority (ElevenLabs: Adam).<br><code>mistral-large-latest</code></td>
</tr>
</table>

---

## What Makes MERIDIAN Different

| | MERIDIAN | Generic AI tools |
|---|---|---|
| **Real-time data** | ✅ Mistral web search connector — agents find *live* information | ❌ Training data only |
| **Multi-perspective** | ✅ Agents argue opposing viewpoints | ❌ Single response that agrees with you |
| **Voice intelligence** | ✅ Three distinct ElevenLabs voices — each agent speaks | ❌ Text only |
| **Interactive** | ✅ Chat with any agent, challenge the verdict | ❌ One-shot response |
| **Transparent** | ✅ Watch agents work in real time via SSE streaming | ❌ Loading spinner → wall of text |

---

## Tech Stack

```
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND          React + Vite + TypeScript                │
│                    WebGL shader orb (OGL) · Dark/Light mode │
├─────────────────────────────────────────────────────────────┤
│  BACKEND           NestJS + TypeScript                      │
│                    Custom agent framework · SSE streaming    │
├─────────────────────────────────────────────────────────────┤
│  AI MODELS         Mistral Small 3 → parallel collection    │
│                    Mistral Large 3 → reasoning & verdict    │
├─────────────────────────────────────────────────────────────┤
│  VOICE             ElevenLabs TTS · eleven_flash_v2_5       │
│                    Per-agent voice IDs · AudioManager        │
├─────────────────────────────────────────────────────────────┤
│  SEARCH            Mistral web_search tool connector        │
│                    Real-time public data — not hallucinated  │
├─────────────────────────────────────────────────────────────┤
│  MONOREPO          Bun workspaces                           │
│                    apps/api · apps/web · packages/shared     │
└─────────────────────────────────────────────────────────────┘
```

---

## Mistral AI Integration

MERIDIAN uses **5 distinct Mistral capabilities**:

| # | Capability | How We Use It |
|---|-----------|---------------|
| 1 | **Chat Completions** | All 3 agents use `chat.complete()` with structured system prompts |
| 2 | **Web Search Tool** | Research + Counterpoint agents use `tools: [{ type: 'web_search' }]` for live data |
| 3 | **JSON Structured Output** | `responseFormat: { type: 'json_object' }` for typed agent responses |
| 4 | **Model Splitting** | Small 3 for fast parallel collection, Large 3 for deep verdict reasoning |
| 5 | **Graceful Fallback** | Web search falls back to chat completion if tool connector unavailable |

---

## Security

The agent chat endpoint includes production-grade guardrails:

- **Prompt injection detection** — regex patterns block common attack vectors
- **Input sanitization** — control character stripping, length limits
- **Rate limiting** — in-memory per-session throttling (30 req/min)
- **Character-locked personas** — agents refuse to break character
- **Context caps** — message history and findings are truncated to prevent context overflow

---

## Run It Yourself

```bash
git clone https://github.com/AXRoux/meridian.git
cd meridian
bun install
cp .env.example .env
```

Add your API keys to `.env`:

```env
MISTRAL_API_KEY=your_key_here        # console.mistral.ai
ELEVENLABS_API_KEY=your_key_here     # elevenlabs.io
```

```bash
bun run dev
# Frontend: http://localhost:5173
# API:      http://localhost:3001
```

---

## Project Structure

```
meridian/
├── apps/
│   ├── api/                      # NestJS backend
│   │   └── src/
│   │       ├── agents/           # BaseAgent + Research, Counterpoint, Verdict
│   │       ├── investigation/    # Orchestrator + SSE controller
│   │       ├── chat/             # Agent chat with security guardrails
│   │       ├── voice/            # ElevenLabs TTS (per-agent voices)
│   │       └── mistral/          # Mistral API service wrapper
│   └── web/                      # React + Vite frontend
│       └── src/
│           ├── components/       # 9 UI components incl. WebGL orb
│           ├── hooks/            # useInvestigation SSE hook
│           └── lib/              # AudioManager singleton
├── packages/shared/              # Shared TypeScript types
└── docs/                         # Demo assets
```

---

## Acknowledgments

- [Mistral AI](https://mistral.ai/) — LLM models and web search
- [ElevenLabs](https://elevenlabs.io/) — Text-to-speech voices
- [NestJS](https://nestjs.com/) — Backend framework
- [Vite](https://vite.dev/) + [React](https://react.dev/) — Frontend
- [OGL](https://github.com/oframe/ogl) — WebGL shader rendering
- [Bun](https://bun.sh/) — Runtime and package manager

---

## License

MIT

---

<p align="center">
  <sub>Built solo by <strong>Vance Poitier</strong> for the Mistral Worldwide Hackathon 2026 — Online Track</sub>
</p>

<p align="center">
  <img src="apps/web/public/assets/mistral-m-rainbow.svg" height="14">
  <sub>&nbsp;Powered by Mistral AI × ElevenLabs</sub>
</p>
