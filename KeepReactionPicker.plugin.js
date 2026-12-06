/**
 * @name KeepReactionPicker
 * @author nathan60107
 * @description Stops new incoming messages from closing the "Add Reaction" emoji picker. Messages in the current channel are held while the picker is open and shown as soon as it closes.
 * @version 1.0.2
 * @website https://github.com/nathan60107/KeepReactionPicker
 * @source https://github.com/nathan60107/KeepReactionPicker/blob/main/KeepReactionPicker.plugin.js
 * @updateUrl https://raw.githubusercontent.com/nathan60107/KeepReactionPicker/main/KeepReactionPicker.plugin.js
 */

module.exports = class KeepReactionPicker {
    constructor(meta) {
        this.meta = meta;
        this.queue = [];
        this.timer = null;
        this.holdStart = 0;
        this.flushing = false;
        this.defaults = {
            maxHoldSeconds: 60, // release held messages after this many seconds no matter what
            ignoreOwnMessages: true // never hold messages you sent yourself
        };
    }

    start() {
        this.settings = Object.assign({}, this.defaults, BdApi.Data.load(this.meta.name, "settings") || {});

        const { Webpack } = BdApi;
        this.UserStore = Webpack.getStore("UserStore");
        this.SelectedChannelStore = Webpack.getStore("SelectedChannelStore");
        // Every Flux store holds a reference to the dispatcher Discord actually uses.
        this.Dispatcher =
            this.UserStore?._dispatcher ||
            this.SelectedChannelStore?._dispatcher ||
            Webpack.getModule(m => m?.dispatch && m?.subscribe && m?.unsubscribe, { searchExports: true });

        if (!this.Dispatcher || !this.SelectedChannelStore) {
            BdApi.UI.showToast(`${this.meta.name}: could not find Discord internals, plugin disabled`, { type: "error" });
            return;
        }
        console.log(`[${this.meta.name}] started, dispatcher found`);

        BdApi.Patcher.instead(this.meta.name, this.Dispatcher, "dispatch", (that, args, original) => {
            const action = args[0];
            if (action?.type === "MESSAGE_CREATE" && !this.flushing) {
                console.log(`[${this.meta.name}] MESSAGE_CREATE seen`, {
                    sameChannel: action.channelId === this.SelectedChannelStore.getChannelId(),
                    optimistic: !!action.optimistic,
                    pickerOpen: this.isPickerOpen()
                });
            }
            if (!this.flushing && this.shouldHold(action)) {
                this.hold(action);
                return Promise.resolve();
            }
            return original.apply(that, args);
        });
    }

    stop() {
        BdApi.Patcher.unpatchAll(this.meta.name);
        this.flush();
    }

    /** Whether an emoji picker (e.g. the reaction picker) is currently open. */
    isPickerOpen() {
        // The reaction emoji picker is rendered inside a popout layer.
        return !!document.querySelector('[class*="layerContainer"] [class*="emojiPicker"]');
    }

    shouldHold(action) {
        if (action?.type !== "MESSAGE_CREATE") return false;
        if (action.optimistic) return false;
        if (action.channelId !== this.SelectedChannelStore.getChannelId()) return false;
        if (this.settings.ignoreOwnMessages) {
            const me = this.UserStore?.getCurrentUser?.()?.id;
            if (me && action.message?.author?.id === me) return false;
        }
        return this.isPickerOpen();
    }

    hold(action) {
        if (!this.queue.length) this.holdStart = Date.now();
        this.queue.push(action);
        console.log(`[${this.meta.name}] holding message ${action.message?.id} (${this.queue.length} held)`);
        if (!this.timer) this.timer = setInterval(() => this.check(), 200);
    }

    check() {
        const expired = Date.now() - this.holdStart > this.settings.maxHoldSeconds * 1000;
        if (!this.isPickerOpen() || expired) this.flush();
    }

    /** Re-dispatch every held message in its original order. */
    flush() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        const pending = this.queue;
        this.queue = [];
        if (!pending.length || !this.Dispatcher) return;
        this.flushing = true;
        try {
            for (const action of pending) {
                try {
                    this.Dispatcher.dispatch(action);
                } catch (e) {
                    console.error(`[${this.meta.name}] failed to release a held message`, e);
                }
            }
        } finally {
            this.flushing = false;
        }
    }

    getSettingsPanel() {
        if (!BdApi.UI.buildSettingsPanel) return null;
        return BdApi.UI.buildSettingsPanel({
            settings: [
                {
                    type: "number",
                    id: "maxHoldSeconds",
                    name: "Maximum hold time (seconds)",
                    note: "If the picker stays open longer than this, held messages are shown anyway.",
                    value: this.settings.maxHoldSeconds
                },
                {
                    type: "switch",
                    id: "ignoreOwnMessages",
                    name: "Never hold my own messages",
                    value: this.settings.ignoreOwnMessages
                }
            ],
            onChange: (_, id, value) => {
                this.settings[id] = id === "maxHoldSeconds" ? Math.max(1, Number(value) || 60) : value;
                BdApi.Data.save(this.meta.name, "settings", this.settings);
            }
        });
    }
};
