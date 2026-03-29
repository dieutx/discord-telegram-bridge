import { config } from "./config.js";

const BASE = `https://api.telegram.org/bot${config.telegramBotToken}`;

async function callTelegram(method: string, body: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${BASE}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const json = (await res.json()) as { ok: boolean; description?: string; parameters?: { retry_after?: number } };

  if (json.ok) return json;

  // Rate-limited — honour retry_after
  if (res.status === 429 && json.parameters?.retry_after) {
    const wait = json.parameters.retry_after * 1000;
    console.warn(`[telegram] rate-limited, waiting ${wait}ms`);
    await sleep(wait);
    return callTelegram(method, body);
  }

  throw new Error(`Telegram ${method} failed (${res.status}): ${json.description ?? "unknown"}`);
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Send with exponential-backoff retry */
export async function sendMessage(text: string, parseMode: "HTML" | "MarkdownV2" = "HTML"): Promise<void> {
  const body = {
    chat_id: config.telegramChatId,
    text,
    parse_mode: parseMode,
    disable_web_page_preview: true,
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt < config.maxRetries; attempt++) {
    try {
      await callTelegram("sendMessage", body);
      return;
    } catch (err) {
      lastErr = err;
      const delay = config.retryBaseMs * 2 ** attempt;
      console.warn(`[telegram] attempt ${attempt + 1} failed, retrying in ${delay}ms`, err);
      await sleep(delay);
    }
  }
  throw lastErr;
}

/** Forward a remote file URL via Telegram sendDocument */
export async function sendDocument(url: string, caption: string): Promise<void> {
  const body = {
    chat_id: config.telegramChatId,
    document: url,
    caption: caption.slice(0, 1024),
    parse_mode: "HTML" as const,
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt < config.maxRetries; attempt++) {
    try {
      await callTelegram("sendDocument", body);
      return;
    } catch (err) {
      lastErr = err;
      const delay = config.retryBaseMs * 2 ** attempt;
      console.warn(`[telegram] sendDocument attempt ${attempt + 1} failed, retrying in ${delay}ms`, err);
      await sleep(delay);
    }
  }
  throw lastErr;
}

/** Forward a remote image URL via Telegram sendPhoto */
export async function sendPhoto(url: string, caption: string): Promise<void> {
  const body = {
    chat_id: config.telegramChatId,
    photo: url,
    caption: caption.slice(0, 1024),
    parse_mode: "HTML" as const,
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt < config.maxRetries; attempt++) {
    try {
      await callTelegram("sendPhoto", body);
      return;
    } catch (err) {
      lastErr = err;
      const delay = config.retryBaseMs * 2 ** attempt;
      console.warn(`[telegram] sendPhoto attempt ${attempt + 1} failed, retrying in ${delay}ms`, err);
      await sleep(delay);
    }
  }
  throw lastErr;
}
