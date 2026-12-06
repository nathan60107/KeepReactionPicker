# KeepReactionPicker

A [BetterDiscord](https://betterdiscord.app/) plugin that stops new messages from closing the **Add Reaction** emoji picker.

## The problem

In a busy channel, you open the reaction picker on a message and start looking for an emoji. Then someone sends a message, and the picker closes before you can choose.

## How it works

- While an emoji picker is open, new messages in the **current channel** are held back for a moment.
- As soon as the picker closes, the held messages appear in their original order. Edits, deletions and reactions that happen meanwhile are applied after them, so nothing is lost or out of order.
- Your own messages and messages in other channels are never held.
- As a safety net, held messages are released after a maximum hold time (60 seconds by default).

## Installation

1. Download [`KeepReactionPicker.plugin.js`](https://raw.githubusercontent.com/nathan60107/KeepReactionPicker/main/KeepReactionPicker.plugin.js).
2. Put it in your BetterDiscord plugins folder:
   - Windows: `%APPDATA%\BetterDiscord\plugins`
   - macOS: `~/Library/Application Support/BetterDiscord/plugins`
   - Linux: `~/.config/BetterDiscord/plugins`
3. In Discord, go to **User Settings → BetterDiscord → Plugins** and enable **KeepReactionPicker**.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| Maximum hold time (seconds) | `60` | If the picker stays open longer than this, held messages are shown anyway. |
| Never hold my own messages | `On` | Messages you send are always shown immediately. |

## Known limitations

- The picker is detected by Discord's CSS class names (`emojiPicker`, `layerContainer`). A Discord update may break this detection.
- The emoji picker opened from the chat input box also triggers holding. This is usually brief and harmless.
- While the picker is open, new messages in the current channel appear only after it closes (or after the maximum hold time).

## License

[MIT](LICENSE)
