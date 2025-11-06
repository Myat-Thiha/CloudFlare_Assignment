/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

import { SummarizeWorkflow } from './summarize.workflow';

// Export the workflow
export { SummarizeWorkflow };

export interface Env {
  AI: any;                       // Workers AI binding
  SESSIONS: KVNamespace;         // KV for history
  ChatRoom: DurableObjectNamespace; // DO for sessions
  SUMMARIZE: Workflow;           // Workflows binding
  MEMVEC?: any;                  // Vectorize binding (optional)
  MODEL_SLUG: string;
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(req.url);
    
    // Chat endpoint
    if (url.pathname === "/api/chat" && req.method === "POST") {
      const body = await req.json<{room: string, message: string, user?: string}>();
      const id = env.ChatRoom.idFromName(body.room || "default");
      const stub = env.ChatRoom.get(id);
      return stub.fetch("https://do/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
    }

    // Get conversation summary
    if (url.pathname === "/api/summary" && req.method === "GET") {
      const room = url.searchParams.get("room") || "default";
      const summary = await env.SESSIONS.get(`hist:sum:${room}`);
      return new Response(JSON.stringify({ 
        room, 
        summary: summary || "No summary available yet. Keep chatting!" 
      }), { 
        headers: { "Content-Type": "application/json" }
      });
    }

    // Health check
    if (url.pathname === "/api/health") {
      return new Response("ok");
    }
    
    return new Response("Not found", { status: 404 });
  }
};

export class ChatRoom {
  state: DurableObjectState;
  env!: Env;
  constructor(state: DurableObjectState, env: Env) { this.state = state; this.env = env; }

  async fetch(request: Request) {
    const body = await request.json() as { message: string; user?: string; room?: string };
    const { message, user = "user", room = "default" } = body;
    const key = `hist:${room}`;

    // 1) Load conversation history from KV and parse into messages
    const historyText = (await this.env.SESSIONS.get(key)) || "";
    const messages: any[] = [
      { role: "system", content: "You are a helpful AI assistant. Provide clear, concise, and friendly responses." }
    ];

    // Parse history into message format
    if (historyText) {
      const lines = historyText.split('\n').filter(l => l.trim());
      for (const line of lines) {
        if (line.startsWith('user:')) {
          messages.push({ role: "user", content: line.substring(5).trim() });
        } else if (line.startsWith('assistant:')) {
          messages.push({ role: "assistant", content: line.substring(10).trim() });
        }
      }
    }

    // Add current user message
    messages.push({ role: "user", content: message });

    // 2) Call Llama 3.3 with chat messages format
    const model = this.env.MODEL_SLUG || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
    
    const aiResp: any = await this.env.AI.run(model, { 
      messages,
      max_tokens: 300, 
      temperature: 0.7 
    });

    const answer: string = aiResp.response || String(aiResp);

    // 3) Append to KV history in simple format (truncate to ~8k chars)
    const next = (historyText + `\nuser: ${message}\nassistant: ${answer}`).slice(-8000);
    await this.env.SESSIONS.put(key, next);

    // 4) Kickoff background summarization workflow (coordination)
    //    Generates a compact summary & stores it under hist:sum:<room>
    await this.env.SUMMARIZE.create({ params: { room } });

    return new Response(JSON.stringify({ answer }), { headers: { "Content-Type": "application/json" }});
  }
}

