const log = document.getElementById("log");
const f = document.getElementById("form");
const msg = document.getElementById("msg");
const summaryBtn = document.getElementById("summaryBtn");
const summaryDiv = document.getElementById("summary");
const summaryContent = document.getElementById("summary-content");

function line(cls, text) { 
  const p = document.createElement("p"); 
  p.className = cls; 
  p.textContent = text; 
  log.appendChild(p); 
  window.scrollTo(0, document.body.scrollHeight); 
}

f.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = msg.value.trim(); 
  if (!text) return;
  
  line("me", `you: ${text}`); 
  msg.value = "";
  
  try {
    const r = await fetch("/api/chat", { 
      method: "POST", 
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ room: "main", message: text })
    });
    const data = await r.json();
    line("bot", `assistant: ${data.answer}`);
  } catch (err) {
    line("bot", `Error: ${err.message}`);
  }
});

summaryBtn.addEventListener("click", async () => {
  summaryDiv.classList.remove("hidden");
  summaryContent.textContent = "Loading summary...";
  
  try {
    const r = await fetch("/api/summary?room=main");
    const data = await r.json();
    summaryContent.textContent = data.summary;
  } catch (err) {
    summaryContent.textContent = `Error loading summary: ${err.message}`;
  }
});
