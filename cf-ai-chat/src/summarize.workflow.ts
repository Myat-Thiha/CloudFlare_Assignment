import { WorkflowEntrypoint, WorkflowEvent, WorkflowStep } from "cloudflare:workers";

/**
 * SummarizeWorkflow - Background workflow for conversation summarization
 * 
 * This workflow runs asynchronously to:
 * 1. Fetch the current conversation history from KV
 * 2. Use Workers AI (Llama 3.3) to generate a concise summary
 * 3. Store the summary back in KV for quick retrieval
 * 
 * This demonstrates Cloudflare Workflows for orchestration/coordination
 */
export class SummarizeWorkflow extends WorkflowEntrypoint<Env> {
  async run(event: WorkflowEvent<{ room: string }>, step: WorkflowStep) {
    const { room } = event.payload;

    // Step 1: Retrieve conversation history from KV
    const historyKey = `hist:${room}`;
    const history = await step.do("fetch history", async () => {
      const hist = await this.env.SESSIONS.get(historyKey);
      return hist || "";
    });

    // If no history exists, exit early
    if (!history) {
      await step.do("log empty history", async () => {
        console.log(`No history found for room: ${room}`);
      });
      return;
    }

    // Step 2: Generate summary using Workers AI
    const summary = await step.do("generate summary", async () => {
      const systemPrompt = "You are a helpful assistant that creates concise summaries. Summarize this chat conversation into 6-8 bullet points capturing the main topics, facts discussed, and any follow-up items.";
      const prompt = `${systemPrompt}\n\nConversation:\n${history}\n\nSummary (in bullet points):`;

      const modelSlug = this.env.MODEL_SLUG || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
      
      const aiResponse: any = await this.env.AI.run(modelSlug, {
        prompt,
        max_tokens: 300,
        temperature: 0.2, // Lower temperature for more focused summaries
      });

      return aiResponse.response || String(aiResponse);
    });

    // Step 3: Store summary in KV
    await step.do("store summary", async () => {
      const summaryKey = `hist:sum:${room}`;
      await this.env.SESSIONS.put(summaryKey, summary);
      console.log(`Summary stored for room: ${room}`);
    });

    // Step 4: (Optional) Generate embeddings for semantic search
    // This is commented out but shows how you could extend with Vectorize
    /*
    await step.do("generate embeddings", async () => {
      if (this.env.MEMVEC) {
        const embeddingResponse: any = await this.env.AI.run(
          "@cf/baai/bge-base-en-v1.5",
          { text: summary }
        );
        
        if (embeddingResponse.data && embeddingResponse.data[0]) {
          await this.env.MEMVEC.upsert([{
            id: `${room}-${Date.now()}`,
            values: embeddingResponse.data[0],
            metadata: { room, timestamp: Date.now() }
          }]);
        }
      }
    });
    */

    return { room, summaryLength: summary.length };
  }
}

// Type definition for the environment
interface Env {
  AI: any;                       // Workers AI binding
  SESSIONS: KVNamespace;         // KV for history
  ChatRoom: DurableObjectNamespace; // DO for sessions
  SUMMARIZE: Workflow;           // Workflows binding
  MEMVEC?: any;                  // Optional Vectorize binding
  MODEL_SLUG: string;            // AI model identifier
}
