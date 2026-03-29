import { Client, GatewayIntentBits, Partials } from "discord.js";
import { config } from "./config.js";
import { forwardMessage } from "./forwarder.js";

export function createDiscordClient(): Client {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.Message, Partials.Channel],
  });

  client.once("ready", (c) => {
    console.log(`[discord] logged in as ${c.user.tag}`);
    console.log(`[discord] watching ${config.allowedChannels.size} channel(s)`);
  });

  client.on("messageCreate", async (msg) => {
    try {
      await forwardMessage(msg);
    } catch (err) {
      console.error("[discord] forward error:", err);
    }
  });

  return client;
}
