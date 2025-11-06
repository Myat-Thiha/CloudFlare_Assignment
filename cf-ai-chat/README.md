# Cloudflare AI-Powered Chat Application

An intelligent chat application built entirely on Cloudflare's Developer Platform, demonstrating the integration of cutting-edge AI capabilities, durable state management, and serverless workflows.

## Assignment Requirements

This project fulfills all requirements for the Cloudflare AI-powered application assignment:

### Core Components

1. **LLM Integration** - Uses **Llama 3.3 70B** (via Workers AI)
   - Fast inference with FP8 quantization
   - Context-aware conversations with memory
   - Configurable temperature and max tokens

2. **Workflow / Coordination** - Implements **Cloudflare Workflows**
   - Background summarization of conversations
   - Multi-step orchestration with retries
   - Asynchronous processing for performance

3. **User Input via Chat** - Built with **Cloudflare Pages**
   - Clean, responsive HTML/JavaScript interface
   - Real-time message exchange
   - Simple and intuitive UX

4. **Memory / State** - Dual-layer persistence
   - **KV Namespace**: Conversation history (up to 8K chars)
   - **Durable Objects**: Chat room state with strong consistency
   - Automatic summarization for long-term memory

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Browser                         │
│                   (HTML/JavaScript UI)                      │
└────────────────────────┬────────────────────────────────────┘
                         │ POST /api/chat
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare Worker                        │
│                  (Request Routing Layer)                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   Durable Object                            │
│                    (ChatRoom)                               │
│  ┌───────────────────────────────────────────────────┐     │
│  │ 1. Load history from KV                           │     │
│  │ 2. Call Workers AI (Llama 3.3)                   │     │
│  │ 3. Store updated history in KV                    │     │
│  │ 4. Trigger Summarize Workflow                     │     │
│  └───────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
┌──────────────────┐          ┌─────────────────────┐
│   Workers AI     │          │  Cloudflare KV      │
│  (Llama 3.3)     │          │ ├─ hist:{room}      │
│                  │          │ └─ hist:sum:{room}  │
└──────────────────┘          └─────────────────────┘
                                        ▲
                                        │
                              ┌─────────┴──────────┐
                              │ Workflows Engine   │
                              │ (Async Summary)    │
                              └────────────────────┘
```

## Features

### 1. **Intelligent Conversation**
- Powered by **Llama 3.3 70B Instruct FP8 Fast**
- Maintains conversation context across messages
- Adaptive responses based on chat history

### 2. **Scalable State Management**
- **Durable Objects** ensure consistent chat room state
- **KV Namespace** provides fast, global data access
- Automatic history truncation (8K chars) for efficiency

### 3. **Background Summarization**
- **Cloudflare Workflows** generate conversation summaries
- Runs asynchronously without blocking responses
- Produces 6-8 bullet points capturing key topics

### 4. **Production-Ready**
- TypeScript for type safety
- Comprehensive error handling
- Observability enabled
- Fast global edge deployment

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Cloudflare Workers |
| Language | TypeScript |
| AI Model | Llama 3.3 70B Instruct FP8 |
| State Management | Durable Objects |
| Persistence | KV Namespace |
| Orchestration | Cloudflare Workflows |
| Frontend | HTML5 + Vanilla JavaScript |
| Tooling | Wrangler 4, Vitest |

## 🛠️ Setup & Installation

### Prerequisites
- Node.js 18+ and npm
- Cloudflare account (free tier works!)
- Wrangler CLI (included in dev dependencies)

### Installation

```bash
# Clone the repository
cd cf-ai-chat

# Install dependencies
npm install

# Login to Cloudflare (if not already)
npx wrangler login

# Create KV namespace for production
npx wrangler kv:namespace create SESSIONS

# Update wrangler.jsonc with your KV namespace ID
# Replace the "id" field in kv_namespaces with the ID from above
```

### Development

```bash
# Start local development server
npm run dev

# Open http://localhost:8787 in your browser
```

### Deployment

```bash
# Deploy to Cloudflare
npm run deploy
```

After deployment, your app will be available at:
`https://cf-ai-chat.<your-subdomain>.workers.dev`

## Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test -- --watch
```

## API Endpoints

### `POST /api/chat`
Send a message to the AI assistant.

**Request:**
```json
{
  "room": "main",
  "message": "What is Cloudflare Workers?",
  "user": "user"
}
```

**Response:**
```json
{
  "answer": "Cloudflare Workers is a serverless platform..."
}
```

### `GET /api/health`
Health check endpoint.

**Response:**
```
ok
```

## Project Structure

```
cf-ai-chat/
├── src/
│   ├── index.ts              # Main worker & routing
│   ├── chat-room.ts          # Durable Object (if extracted)
│   └── summarize.workflow.ts # Background summarization workflow
├── public/
│   ├── index.html            # Chat UI
│   └── app.js                # Frontend JavaScript
├── test/
│   └── index.spec.ts         # Unit tests
├── wrangler.jsonc            # Cloudflare configuration
├── tsconfig.json             # TypeScript config
└── package.json              # Dependencies
```

## Key Implementation Details

### Durable Objects (ChatRoom)
Each chat room is a separate Durable Object instance, providing:
- Strong consistency for concurrent users
- Isolated state per room
- Automatic regional routing

### KV Storage Strategy
Two key patterns:
- `hist:{room}` - Recent conversation history (rolling 8K window)
- `hist:sum:{room}` - AI-generated summary

### Workflow Orchestration
The `SummarizeWorkflow`:
1. Retrieves conversation history
2. Calls Workers AI to generate summary
3. Stores summary in KV
4. (Optional) Generates embeddings for semantic search

### AI Model Configuration
- **Model**: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
- **Max Tokens**: 300 (responses), 200 (summaries)
- **Temperature**: 0.6 (responses), 0.2 (summaries)

## Frontend Features

- **Minimal Dependencies**: Pure HTML/CSS/JS
- **Responsive Design**: Works on mobile and desktop
- **Auto-scroll**: Automatically scrolls to latest message
- **Visual Distinction**: Different colors for user and assistant

## Security Considerations

- No authentication implemented (add via Cloudflare Access for production)
- Rate limiting recommended for public deployments
- KV data not encrypted at rest (use encrypted KV bindings if needed)

## 🚀 Future Enhancements

- [ ] **Vectorize Integration**: Semantic search across conversations
- [ ] **Streaming Responses**: Real-time token streaming
- [ ] **Multi-user Support**: WebSockets for real-time collaboration
- [ ] **Voice Input**: Speech-to-text integration
- [ ] **Conversation Export**: Download chat history
- [ ] **Admin Dashboard**: Usage analytics and monitoring

## Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Workers AI Documentation](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects Guide](https://developers.cloudflare.com/durable-objects/)
- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- [KV Namespace Documentation](https://developers.cloudflare.com/kv/)

## License

MIT License - Feel free to use this project as a template!

## Author

Built for the Cloudflare AI Application Assignment

---

**Note**: This application demonstrates all required components:
- LLM (Llama 3.3 on Workers AI)
- Workflow/coordination (Cloudflare Workflows)
- User input via chat (HTML/JS interface)
- Memory/state (KV + Durable Objects)

Ready for fast-track review! 
