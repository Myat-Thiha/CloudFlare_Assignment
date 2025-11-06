# Cloudflare AI Chat Application

A production-ready AI-powered chat application built entirely on Cloudflare's Developer Platform, featuring Llama 3.3 70B for intelligent conversations.

## Features

- **AI-Powered Conversations** - Llama 3.3 70B Instruct via Workers AI
- **Persistent Memory** - KV Namespace + Durable Objects for conversation history
- **Background Workflows** - Automatic conversation summarization
- **Global Edge Deployment** - Fast responses worldwide via Cloudflare Workers

## Quick Start

### Prerequisites
- Node.js 18+
- Cloudflare account (free tier works)

### Setup

```bash
# Navigate to project
cd cf-ai-chat

# Install dependencies
npm install

# Authenticate with Cloudflare
npx wrangler login

# Create KV namespace
npx wrangler kv:namespace create SESSIONS
# Copy the namespace ID and update wrangler.jsonc

# Start development server
npm run dev
```

Open http://localhost:8787 in your browser.

### Deploy

```bash
npm run deploy
```

## Project Structure

```
cf-ai-chat/
├── src/
│   ├── index.ts              # Main Worker + Durable Object
│   └── summarize.workflow.ts # Background summarization workflow
├── public/
│   ├── index.html            # Chat UI
│   └── app.js                # Frontend logic
└── wrangler.jsonc            # Cloudflare configuration
```

## Architecture

```
User → Worker → Durable Object → Workers AI (Llama 3.3)
                      ↓
                  KV Storage
                      ↓
              Workflows (Summary)
```

## Assignment Compliance

**LLM**: Llama 3.3 70B on Workers AI  
**Workflow**: Cloudflare Workflows for orchestration  
**User Input**: Chat interface via Cloudflare Pages  
**Memory/State**: KV Namespace + Durable Objects  

## Documentation

- [Detailed README](cf-ai-chat/README.md) - Full documentation
- [Assignment Compliance](cf-ai-chat/ASSIGNMENT_COMPLIANCE.md) - Requirements proof
- [Deployment Guide](cf-ai-chat/DEPLOYMENT.md) - Complete deployment checklist

## Tech Stack

- **Runtime**: Cloudflare Workers
- **Language**: TypeScript
- **AI Model**: Llama 3.3 70B Instruct FP8
- **State**: Durable Objects + KV Namespace
- **Orchestration**: Cloudflare Workflows
- **Frontend**: HTML5 + Vanilla JavaScript

## API Endpoints

- `POST /api/chat` - Send message to AI
- `GET /api/summary?room=<name>` - Get conversation summary
- `GET /api/health` - Health check

## Key Capabilities Demonstrated

- Multi-layer coordination (Workers + Durable Objects + Workflows)
- Dual-layer state management (KV for speed, DO for consistency)
- Background task orchestration
- AI model integration with conversation context
- Production-ready TypeScript code

## License

MIT

---

**Built for Cloudflare AI Application Assignment - Ready for fast-track review!** 
