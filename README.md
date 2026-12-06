# KeepReactionPicker

A [BetterDiscord](https://betterdiscord.app/) plugin that stops new messages from closing the **Add Reaction** emoji picker.

## The problem

In a busy channel, you open the reaction picker on a message and start looking for an emoji. Then someone sends a message, and the picker closes before you can choose.

It does not happen right away. It starts once the channel has **60 messages loaded**, and then happens on every new message.

## Why it happens

Discord keeps at most 60 messages loaded per channel. Once that limit is reached, each new message makes Discord drop the oldest loaded message. Dropping it re-lays out the message list, and that closes any open popout, including the emoji picker.

## How the plugin fixes it

While an emoji picker is open, the plugin tells Discord to skip dropping old messages.

- New messages still appear **instantly**. Nothing is delayed or hidden.
- The list just grows past 60 for a moment. The first new message after you close the picker trims it back down as usual.

## Installation

1. Download [`KeepReactionPicker.plugin.js`](KeepReactionPicker.plugin.js).
2. Put it in your BetterDiscord plugins folder:
   - Windows: `%APPDATA%\BetterDiscord\plugins`
   - macOS: `~/Library/Application Support/BetterDiscord/plugins`
   - Linux: `~/.config/BetterDiscord/plugins`
3. In Discord, go to **User Settings → BetterDiscord → Plugins** and enable **KeepReactionPicker**.

## Known limitations

- The picker is detected by Discord's CSS class names (`emojiPicker`, `layerContainer`). A Discord update may break this detection.
- The plugin relies on Discord's internal `truncateTop` method. If Discord renames it, the plugin shows an error toast and does nothing.
- The emoji picker opened from the chat input box also counts as "open". This only delays trimming old messages and has no visible effect.

## License

[MIT](LICENSE)
