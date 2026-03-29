# discord-telegram-bridge

Forwards messages from specific Discord channels to a Telegram chat via an official Discord bot and the Telegram Bot API.

## Features

- Listens to `messageCreate` on allowlisted channels only
- Ignores bot messages
- Forwards text, embeds (title/description/fields/footer), and attachments (images as photos, rest as documents)
- Deduplicates repeated sends within a configurable TTL
- Exponential-backoff retry on Telegram API errors
- Respects Telegram 429 rate limits (`retry_after`)
- Graceful shutdown on SIGINT/SIGTERM

## Setup

### 1. Create a Discord bot

1. Go to https://discord.com/developers/applications and create an app
2. Under **Bot**, click **Reset Token** and copy it
3. Enable **Message Content Intent** under Privileged Gateway Intents
4. Invite the bot to your server with the URL:
   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_APP_ID&scope=bot&permissions=65536
   ```
   (65536 = Read Message History; the bot also needs View Channel access)

### 2. Create a Telegram bot

1. Message [@BotFather](https://t.me/BotFather) on Telegram and create a bot
2. Copy the token
3. Get your chat ID: message [@userinfobot](https://t.me/userinfobot) or call `https://api.telegram.org/bot<TOKEN>/getUpdates` after sending a message to your bot

### 3. Get Discord channel IDs

Enable Developer Mode in Discord settings, then right-click a channel and **Copy Channel ID**.

### 4. Configure

```bash
cp .env.example .env
# Fill in all values in .env
```

### 5. Run

**With Docker:**
```bash
docker compose up -d
docker compose logs -f
```

**Without Docker:**
```bash
npm install
npm run build
npm start
```

**Dev mode (auto-reload):**
```bash
npm install
npm run dev
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DISCORD_BOT_TOKEN` | Yes | Discord bot token |
| `TELEGRAM_BOT_TOKEN` | Yes | Telegram bot token from BotFather |
| `TELEGRAM_CHAT_ID` | Yes | Target Telegram chat/group/channel ID |
| `DISCORD_CHANNEL_IDS` | Yes | Comma-separated Discord channel IDs |
| `DEDUP_TTL_SECONDS` | No | Dedup window (default: 300) |
| `MAX_RETRIES` | No | Telegram retry attempts (default: 3) |
| `RETRY_BASE_MS` | No | Base retry delay in ms (default: 1000) |

## Message Format

Messages arrive in Telegram as:

```
#channel-name | AuthorName

Message content here

Embed Title
Embed description...
```

Images are sent as photos; other files as documents.
