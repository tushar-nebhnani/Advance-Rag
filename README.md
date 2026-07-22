# 🎓 ChaiCode Advanced RAG Patterns Course Assistant

A full-stack **Next.js 15** Advanced RAG (Retrieval-Augmented Generation) application designed specifically for course video subtitle files (`.vtt`). Students can ask questions about course topics and receive detailed, accurate answers with exact citations including **Module**, **Chapter**, and precise **Timestamps** (`HH:MM:SS`).

---

## 🌟 Key Features

- 🟠 **Modern Orange Theme UI**: Premium ChatGPT-style user interface built with Tailwind CSS, featuring a sleek Orange color palette with Light & Dark mode support.
- 💬 **Persistent Chat Sessions**: Full chat history support saved in local storage with multi-session management and new conversation capabilities.
- ⚡ **Sub-Second Vector Search**: Ultra-fast vector retrieval pipeline utilizing **Qdrant Vector Database** (with fast in-memory fallback) and 384-dimensional term embeddings.
- 🤖 **Groq LLM Engine**: Powered by Groq's high-speed inference engine (`llama-3.3-70b-versatile` & `llama-3.1-8b-instant`).
- 🛡️ **Strict Content Guardrails**: Automatically detects and blocks off-topic, political, religious, or sensitive queries with informative policy feedback.
- 📍 **Exact Video Subtitle Citations**: Every answer provides direct references to exact course modules, video chapters, and timeframes (`00:00:04 - 00:00:50`).

---

## 📐 System Architecture

```
                 [ User Question ]
                         │
                         ▼
┌────────────────────────────────────────────────────────┐
│ 1. Input Guardrails & PII Sanitization                 │
│    • Regex PII Masking                                 │
│    • Content Policy Enforcement (Off-Topic Block)      │
└───────────────────┬────────────────────────────────────┘
                    │
                    ▼
┌────────────────────────────────────────────────────────┐
│ 2. Vector Retrieval Pipeline                           │
│    • 384-dimensional vector embedding                  │
│    • Qdrant Vector Cloud / Fast Local Fallback         │
└───────────────────┬────────────────────────────────────┘
                    │
                    ▼
┌────────────────────────────────────────────────────────┐
│ 3. Single-Pass Answer Generation                       │
│    • Groq API (llama-3.3-70b-versatile)                │
│    • Strict citation format enforcement                │
└───────────────────┬────────────────────────────────────┘
                    │
                    ▼
┌────────────────────────────────────────────────────────┐
│ 4. Output Guardrails                                   │
│    • PII Sanitization & Citation Verification          │
└───────────────────┬────────────────────────────────────┘
                    │
                    ▼
           [ Final Response with Timestamps ]
```

---

## 🛠️ Tech Stack

| Category | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, React 19, TypeScript) |
| **Styling** | Tailwind CSS + Vanilla CSS Tokens (Orange Theme) |
| **LLM Engine** | Groq SDK (`llama-3.3-70b-versatile`) |
| **Vector DB** | Qdrant Cloud (`@qdrant/js-client-rest`) |
| **Icons** | Lucide React |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure your API keys in `.env.local`:
```env
GROQ_API_KEY=your_groq_api_key
QDRANT_URL=your_qdrant_url
QDRANT_API_KEY=your_qdrant_api_key
```

### 3. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser to test the chatbot.

---

## 📁 Repository Structure

```
Advance-Rag/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ingest/route.ts   # Subtitle parsing & vector indexing endpoint
│   │   │   └── query/route.ts    # Advanced RAG query pipeline endpoint
│   │   ├── globals.css           # Global theme variables & gradients
│   │   ├── layout.tsx            # App root layout & metadata
│   │   └── page.tsx              # Chat interface component (Orange Theme)
│   └── lib/
│       ├── crag.ts               # Answer generation & evaluation logic
│       ├── embeddings.ts         # Fast 384-dim vectorizer
│       ├── groqClient.ts         # Groq SDK API client
│       ├── guardrails.ts         # Content guardrails & PII detector
│       ├── qdrantClient.ts       # Qdrant client connection & search
│       ├── queryRouter.ts        # Query intent classifier
│       ├── types.ts              # TypeScript interface definitions
│       └── vttParser.ts          # VTT subtitle parser & text chunker
├── resources/                    # VTT subtitle transcripts folder
├── .env.example                  # Environment variables template
├── .gitignore                    # Submission git exclusion rules
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

---

## 📜 Submission Note

This repository contains the complete source code and local development setup for the **ChaiCode Advanced RAG Patterns Course Assistant** project. Secrets and build outputs are safely excluded via `.gitignore`.
