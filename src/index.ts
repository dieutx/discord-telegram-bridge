import { config } from "./config.js";
import { createDiscordClient } from "./discord.js";

async function main() {
  console.log("[bridge] starting discord-telegram bridge");

  const client = createDiscordClient();
  await client.login(config.discordToken);

  // Graceful shutdown
  const shutdown = () => {
    console.log("[bridge] shutting down...");
    client.destroy();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[bridge] fatal:", err);
  process.exit(1);
});
