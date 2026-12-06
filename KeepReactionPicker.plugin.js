/**
 * @name KeepReactionPicker
 * @author nathan60107
 * @description Stops new incoming messages from closing the "Add Reaction" emoji picker. Messages still appear instantly.
 * @version 2.0.0
 * @website https://github.com/nathan60107/KeepReactionPicker
 * @source https://github.com/nathan60107/KeepReactionPicker/blob/main/KeepReactionPicker.plugin.js
 * @updateUrl https://raw.githubusercontent.com/nathan60107/KeepReactionPicker/main/KeepReactionPicker.plugin.js
 */

/*
 * Why the picker closes:
 * Discord keeps at most 60 messages loaded per channel. Once that limit is reached,
 * every new message makes Discord drop the oldest one (ChannelMessages#truncateTop).
 * That re-layout of the message list closes any open popout, including the emoji picker.
 *
 * Fix:
 * While an emoji picker is open, skip truncateTop. New messages are shown immediately;
 * the list just grows past 60 for a moment. The next message after the picker closes
 * trims it back down as usual.
 */

module.exports = class KeepReactionPicker {
    constructor(meta) {
        this.meta = meta;
    }

    start() {
        const proto = this.getChannelMessagesPrototype();
        if (!proto || typeof proto.truncateTop !== "function") {
            BdApi.UI.showToast(`${this.meta.name}: could not find Discord internals, plugin disabled`, { type: "error" });
            return;
        }

        BdApi.Patcher.instead(this.meta.name, proto, "truncateTop", (that, args, original) => {
            if (this.isPickerOpen()) return that; // keep the message list unchanged
            return original.apply(that, args);
        });
    }

    stop() {
        BdApi.Patcher.unpatchAll(this.meta.name);
    }

    getChannelMessagesPrototype() {
        const { Webpack } = BdApi;
        const ChannelMessages = Webpack.getModule(
            m => m?.prototype?.truncateTop && m?.prototype?.receiveMessage,
            { searchExports: true }
        );
        if (ChannelMessages) return ChannelMessages.prototype;

        // Fallback: take the prototype from a live ChannelMessages instance.
        const MessageStore = Webpack.getStore("MessageStore");
        const channelId = Webpack.getStore("SelectedChannelStore")?.getChannelId();
        const instance = channelId && MessageStore?.getMessages(channelId);
        return instance ? Object.getPrototypeOf(instance) : null;
    }

    /** Whether an emoji picker (e.g. the reaction picker) is currently open. */
    isPickerOpen() {
        return !!document.querySelector('[class*="layerContainer"] [class*="emojiPicker"]');
    }
};
