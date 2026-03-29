import type { Message, Embed } from "discord.js";
import { config } from "./config.js";
import { isDuplicate } from "./dedup.js";
import { sendMessage, sendPhoto, sendDocument } from "./telegram.js";

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatEmbed(embed: Embed): string {
  const parts: string[] = [];
  if (embed.title) parts.push(`<b>${escapeHtml(embed.title)}</b>`);
  if (embed.description) parts.push(escapeHtml(embed.description));
  if (embed.fields.length) {
    for (const f of embed.fields) {
      parts.push(`<b>${escapeHtml(f.name)}</b>: ${escapeHtml(f.value)}`);
    }
  }
  if (embed.footer?.text) parts.push(`<i>${escapeHtml(embed.footer.text)}</i>`);
  if (embed.url) parts.push(embed.url);
  return parts.join("\n");
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp)$/i;

export async function forwardMessage(msg: Message): Promise<void> {
  // Gate checks
  if (!config.allowedChannels.has(msg.channelId)) return;
  // Allow webhook/crosspost messages (from followed announcement channels) but skip other bots
  const isCrosspost = msg.flags.has("Crossposted") || msg.flags.has("IsCrosspost") || msg.webhookId !== null;
  if (msg.author.bot && !isCrosspost) return;
  if (isDuplicate(msg.id, msg.content)) return;

  const channelName = "name" in msg.channel ? (msg.channel as { name: string }).name : msg.channelId;
  const sourceRef = msg.reference?.guildId ? " (followed)" : "";
  const header = `<b>#${escapeHtml(channelName)}</b> | <b>${escapeHtml(msg.author.displayName ?? msg.author.username)}</b>${sourceRef}`;

  // Build text body
  const textParts: string[] = [header];
  if (msg.content) textParts.push(escapeHtml(msg.content));

  // Embeds — skip auto-generated link previews (type "link"/"image"/"video"/"gifv")
  // and skip "rich" embeds that just repeat a URL already in the message content
  for (const embed of msg.embeds) {
    if (embed.data.type && embed.data.type !== "rich") continue;
    if (embed.url && msg.content.includes(embed.url)) continue;
    const formatted = formatEmbed(embed);
    if (formatted) textParts.push(formatted);
  }

  const body = textParts.join("\n\n");

  // Send main text (only if there's content beyond the header)
  if (msg.content || msg.embeds.length) {
    await sendMessage(body.slice(0, 4096));
  }

  // Attachments
  for (const att of msg.attachments.values()) {
    const caption = `${header}\n${escapeHtml(att.name ?? "file")}`;
    try {
      if (att.contentType?.startsWith("image/") || IMAGE_EXT.test(att.name ?? "")) {
        await sendPhoto(att.url, caption);
      } else {
        await sendDocument(att.url, caption);
      }
    } catch (err) {
      console.error(`[forwarder] failed to send attachment ${att.name}:`, err);
      // Fallback: send as link in text
      await sendMessage(`${caption}\n${att.url}`);
    }
  }

  // Edge case: message with only attachments and no text/embeds
  if (!msg.content && !msg.embeds.length && !msg.attachments.size) {
    // Sticker-only or system message — skip silently
    return;
  }

  console.log(`[forwarder] forwarded msg ${msg.id} from #${channelName}`);
}
