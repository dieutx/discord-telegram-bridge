import { createHash } from "node:crypto";
import { config } from "./config.js";

const seen = new Map<string, number>(); // hash -> expiry timestamp

/** Returns true if this message was already forwarded recently */
export function isDuplicate(discordMessageId: string, content: string): boolean {
  const hash = createHash("sha256")
    .update(`${discordMessageId}:${content}`)
    .digest("hex")
    .slice(0, 16);

  const now = Date.now();

  // Prune expired entries (lazy sweep)
  if (seen.size > 500) {
    for (const [k, exp] of seen) {
      if (exp < now) seen.delete(k);
    }
  }

  if (seen.has(hash) && seen.get(hash)! > now) return true;

  seen.set(hash, now + config.dedupTtlSeconds * 1000);
  return false;
}
