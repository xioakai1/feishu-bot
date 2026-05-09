// Feishu Bot + DeepSeek V4 — WebSocket long-connection via official SDK
import { createLarkChannel, Domain } from "@larksuiteoapi/node-sdk";

const APP_ID = "cli_a9774bba67381be9";
const APP_SECRET = "Tj7fqVpU1Rbne58GovScnd2jvtP1mcKq";
const BOT_OPEN_ID = "ou_9ffab82de2fa86dda1580fd7d0581d33";
const DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY || "";
const DEEPSEEK_BASE = "https://api.deepseek.com";

async function chatDeepSeek(userMessage) {
  if (!DEEPSEEK_KEY) return "❌ DEEPSEEK_API_KEY 未设置。";
  const res = await fetch(`${DEEPSEEK_BASE}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${DEEPSEEK_KEY}` },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: "你是一个飞书群聊助手，回答简洁、准确。用中文回复。" },
        { role: "user", content: userMessage },
      ],
      max_tokens: 1024,
    }),
  });
  const d = await res.json();
  if (d.error) return `❌ DeepSeek: ${d.error.message}`;
  return d.choices?.[0]?.message?.content || "(无回复)";
}

const channel = createLarkChannel({
  appId: APP_ID,
  appSecret: APP_SECRET,
  domain: Domain.Feishu,
  loggerLevel: "debug",
});

channel.on("message", async (msg) => {
  // Only respond to p2p chats or @bot mentions in groups
  if (msg.chatType !== "p2p" && !msg.mentionedBot) {
    console.log(`[skip] group message without @bot`);
    return;
  }

  const text = msg.content?.trim() || "你好";
  console.log(`[msg] ${msg.senderId}: ${text}`);

  const reply = await chatDeepSeek(text);
  console.log(`[ds]  ${reply.slice(0, 100)}`);

  await channel.send(msg.chatId, { text: reply }, { replyTo: msg.messageId });
  console.log(`[reply] sent`);
});

console.log("Feishu Bot + DeepSeek V4 (WebSocket via SDK)");
if (!DEEPSEEK_KEY) console.log("⚠ DEEPSEEK_API_KEY 未设置!");

channel.connect().then(() => {
  console.log("[channel] connected & ready");
}).catch((err) => {
  console.error("[channel] connect failed:", err.message);
  process.exit(1);
});
