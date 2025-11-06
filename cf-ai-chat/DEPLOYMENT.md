# Deployment Checklist

## Pre-Deployment Setup

### Step 1: Authenticate with Cloudflare
```bash
npx wrangler login
```
- Opens browser for OAuth
- Complete authentication
- Verify success message

### Step 2: Create KV Namespace
```bash
# Create production namespace
npx wrangler kv:namespace create SESSIONS

# Expected output:
# ⛅️ wrangler 4.x.x
# 🌀 Creating namespace with title "cf-ai-chat-SESSIONS"
# ✨ Success!
# Add the following to your configuration file in your kv_namespaces array:
# { binding = "SESSIONS", id = "abc123def456..." }
```

**Copy the namespace ID** from the output!

### Step 3: Update wrangler.jsonc

Open `wrangler.jsonc` and replace the KV namespace configuration:

```jsonc
"kv_namespaces": [
  {
    "binding": "SESSIONS",
    "id": "YOUR_PRODUCTION_ID_HERE",     // ← Paste ID from Step 2
    "preview_id": "YOUR_PRODUCTION_ID_HERE"  // ← Same ID for preview
  }
]
```

### Step 4: Verify Configuration

Run type generation to ensure everything is configured correctly:

```bash
npm run cf-typegen
```

Expected output:
```
✨ Types written to worker-configuration.d.ts
```

## Local Testing

### Step 5: Start Development Server
```bash
npm run start
```

Wait for:
```
Your Worker has access to the following bindings:
env.ChatRoom      Durable Object    local
env.SUMMARIZE     Workflow          local
env.SESSIONS      KV Namespace      local
env.AI            AI                remote
```

### Step 6: Test in Browser

1. Open http://localhost:8787
2. Send a test message: "Hello, how are you?"
3. Verify AI responds
4. Send 2-3 more messages
5. Click "Get Summary" button
6. Verify summary appears (may take a moment for workflow to complete)

### Step 7: Test API Endpoints

```bash
# Test health endpoint
curl http://localhost:8787/api/health

# Test chat endpoint
curl -X POST http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"room":"test","message":"What is Cloudflare?"}'

# Test summary endpoint (after sending some messages)
curl http://localhost:8787/api/summary?room=test
```

## Production Deployment

### Step 8: Deploy to Cloudflare
```bash
npm run deploy
```

Expected output:
```
⛅️ wrangler 4.x.x
------------------
Your worker has access to the following bindings:
- KV Namespaces:
  - SESSIONS: abc123def456...
- Durable Objects:
  - ChatRoom
- Workflows:
  - SUMMARIZE
- Vars:
  - MODEL_SLUG: "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  
Total Upload: XX.XX KiB / gzip: XX.XX KiB
Uploaded cf-ai-chat (X.XX sec)
Published cf-ai-chat (X.XX sec)
  https://cf-ai-chat.YOUR-SUBDOMAIN.workers.dev
```

### Step 9: Verify Production Deployment

```bash
# Set your deployed URL
export DEPLOYED_URL="https://cf-ai-chat.YOUR-SUBDOMAIN.workers.dev"

# Test health
curl $DEPLOYED_URL/api/health

# Test chat
curl -X POST $DEPLOYED_URL/api/chat \
  -H "Content-Type: application/json" \
  -d '{"room":"prod-test","message":"Hello from production!"}'
```

### Step 10: Open in Browser

1. Visit your deployed URL
2. Test the full chat experience
3. Verify AI responses
4. Test summary generation
5. Check different chat rooms work

## Post-Deployment Verification

### Monitoring & Logs

1. Visit [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to Workers & Pages
3. Select `cf-ai-chat`
4. Check:
   - Real-time logs
   - Request analytics
   - Error rates
   - Performance metrics

### KV Data Verification

```bash
# List all keys in your KV namespace
npx wrangler kv:key list --binding=SESSIONS

# View specific history
npx wrangler kv:key get "hist:main" --binding=SESSIONS

# View specific summary
npx wrangler kv:key get "hist:sum:main" --binding=SESSIONS
```

### Durable Objects Status

```bash
# List active Durable Object instances
npx wrangler dev --local

# In another terminal:
curl http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"room":"room1","message":"test"}'
```

## Troubleshooting

### Issue: "Worker threw JavaScript exception"

**Cause**: Likely missing or incorrect bindings

**Solution**:
1. Verify all bindings in `wrangler.jsonc`
2. Run `npm run cf-typegen`
3. Check KV namespace ID is correct
4. Ensure you're on a plan that supports Workers AI

### Issue: "KV Namespace not found"

**Cause**: KV namespace ID doesn't match

**Solution**:
```bash
# List your KV namespaces
npx wrangler kv:namespace list

# Update wrangler.jsonc with correct ID
```

### Issue: "AI model not available"

**Cause**: Workers AI requires a paid plan or has free tier limits

**Solution**:
1. Check your Cloudflare plan
2. Verify Workers AI is enabled
3. Check daily quota hasn't been exceeded
4. Try again in a few minutes (rate limiting)

### Issue: Workflow not running

**Cause**: Workflows may not be available in all regions/plans

**Solution**:
1. Check Cloudflare dashboard for Workflow status
2. Verify workflow binding in `wrangler.jsonc`
3. Check workflow logs in dashboard

### Issue: "Cannot read property of undefined"

**Cause**: TypeScript types out of sync

**Solution**:
```bash
npm run cf-typegen
# Restart your editor/IDE
```

## Performance Optimization

### Enable Smart Placement (Optional)

Uncomment in `wrangler.jsonc`:
```jsonc
"placement": { "mode": "smart" }
```

This automatically places your Worker near your Durable Objects for lower latency.

### Adjust AI Parameters

Edit `src/index.ts` ChatRoom class:
```typescript
const aiResp = await this.env.AI.run(model, { 
  prompt, 
  max_tokens: 300,      // Increase for longer responses
  temperature: 0.6      // 0.0 = focused, 1.0 = creative
});
```

### History Management

Current limit: 8,000 characters
To adjust, edit `src/index.ts`:
```typescript
const next = (history + `\n${user}: ${message}\nassistant: ${answer}`).slice(-8000);
//                                                                              ^^^^
//                                                                         Adjust this
```

## Security Hardening (Production)

### Add Rate Limiting

```typescript
// In src/index.ts, add to fetch handler:
const rateLimitKey = `rate:${req.headers.get('cf-connecting-ip')}`;
const count = await env.SESSIONS.get(rateLimitKey);
if (count && parseInt(count) > 100) {
  return new Response("Rate limit exceeded", { status: 429 });
}
await env.SESSIONS.put(rateLimitKey, String((parseInt(count || "0") + 1)), { expirationTtl: 3600 });
```

### Add Authentication

Use Cloudflare Access or implement API key:
```typescript
const authHeader = req.headers.get('Authorization');
if (authHeader !== `Bearer ${env.API_KEY}`) {
  return new Response("Unauthorized", { status: 401 });
}
```

### Input Validation

```typescript
const body = await req.json();
if (!body.message || body.message.length > 1000) {
  return new Response("Invalid message", { status: 400 });
}
```

## Success Criteria

- Local development server runs without errors
- Can send messages and receive AI responses
- Summaries are generated and retrievable
- Production deployment succeeds
- Production URL is accessible
- No errors in Cloudflare dashboard
- Logs show successful requests
- All API endpoints respond correctly

## Next Steps

1. **Custom Domain**: Add via Cloudflare Dashboard
2. **Analytics**: Set up Workers Analytics
3. **Monitoring**: Configure alerts for errors
4. **Scaling**: Monitor usage and adjust resources
5. **Features**: Add voice input, export chat, etc.

---

## Deployment Complete!

Your AI-powered chat application is now live on Cloudflare's global network!

**Share your URL**: `https://cf-ai-chat.YOUR-SUBDOMAIN.workers.dev`

**View Logs**: [Cloudflare Dashboard](https://dash.cloudflare.com/)

**Need Help?**: Check [Cloudflare Docs](https://developers.cloudflare.com/workers/)
