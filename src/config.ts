import "dotenv/config";

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

export const config = {
  discordToken: required("DISCORD_BOT_TOKEN"),
  telegramBotToken: required("TELEGRAM_BOT_TOKEN"),
  telegramChatId: required("TELEGRAM_CHAT_ID"),

  /** Comma-separated Discord channel IDs to forward from */
  allowedChannels: new Set(
    required("DISCORD_CHANNEL_IDS").split(",").map((s) => s.trim()).filter(Boolean)
  ),

  /** Seconds to keep message hashes for dedup (default 5 min) */
  dedupTtlSeconds: Number(process.env.DEDUP_TTL_SECONDS ?? "300"),

  /** Max retries on Telegram send failure */
  maxRetries: Number(process.env.MAX_RETRIES ?? "3"),

  /** Base delay in ms between retries (exponential backoff) */
  retryBaseMs: Number(process.env.RETRY_BASE_MS ?? "1000"),
};
