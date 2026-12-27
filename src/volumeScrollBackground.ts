/*
 * Volume Scroll - Scrollable volume for any video on the internet
 * Copyright (C) 2026  Fredrik Wilhelmsen
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import browser from "webextension-polyfill";
import {
    defaultSettings,
    Settings,
    ExtensionData,
    defaultExtensionData,
} from "./types";
import { debug } from "./utils";
import ExtPay from 'extpay';

const extpay = ExtPay('volume-scroll');
extpay.startBackground();

// Listen for the payment confirmation globally
extpay.onPaid.addListener(async (user) => {
    if (user.paid) {
        // Find all tabs where your volume overlay content script might be running
        const tabs = await browser.tabs.query({});

        for (const tab of tabs) {
            // Safely notify the content scripts in real-time
            if (tab.id !== undefined) {
                browser.tabs.sendMessage(tab.id, { type: "PAYMENT_SUCCESSFUL" }).catch(() => {
                    // Silently catch errors for tabs where content script isn't running
                });
            }
        }
    }
});

// Helper function to update action badge indicator for unread updates
async function updateExtensionBadge() {
    const syncData = await browser.storage.sync.get("extensionData");
    const data = syncData.extensionData as ExtensionData | undefined;
    const currentVersion = browser.runtime.getManifest().version;
    const action = browser.action || (browser as any).browserAction;

    if (!action) return;

    if (data && data.lastVersionRead !== currentVersion) {
        if (action.setBadgeText) {
            await action.setBadgeText({ text: "1" });
        }
        if (action.setBadgeBackgroundColor) {
            await action.setBadgeBackgroundColor({ color: "#3b82f6" });
        }
        if (action.setBadgeTextColor) {
            await action.setBadgeTextColor({ color: "#ffffff" });
        }
    } else {
        if (action.setBadgeText) {
            await action.setBadgeText({ text: "" });
        }
    }
}

// Registers a declarativeNetRequest dynamic rule that injects
//`Access-Control-Allow-Origin: *` on all media (video/audio) responses.

async function registerCorsRule() {
    const dnr = (browser as any).declarativeNetRequest;
    if (!dnr) return; // Extension API not available (shouldn't happen in MV3)

    const RULE_ID = 1;

    try {
        // Remove any pre-existing rule with this ID to ensure idempotency
        await dnr.updateDynamicRules({
            removeRuleIds: [RULE_ID],
            addRules: [
                {
                    id: RULE_ID,
                    priority: 1,
                    action: {
                        type: "modifyHeaders",
                        responseHeaders: [
                            {
                                header: "Access-Control-Allow-Origin",
                                operation: "set",
                                value: "*",
                            },
                            {
                                header: "Access-Control-Expose-Headers",
                                operation: "set",
                                value: "*",
                            },
                        ],
                    },
                    condition: {
                        resourceTypes: ["media"],
                    },
                },
            ],
        });
    } catch (e) {
        // DNR may not be supported in all environments
        debug("Failed to register CORS declarativeNetRequest rule:", e);
    }
}

browser.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === "install") {
        // First time install
        const defaultData: ExtensionData = {
            ...defaultExtensionData,
            lastVersionRead: browser.runtime.getManifest().version,
        };
        await browser.storage.sync.set({ extensionData: defaultData });
    } else if (details.reason === "update") {
        // Extension updated
        const syncData = await browser.storage.sync.get("extensionData");

        const currentData = (syncData.extensionData ||
            {}) as Partial<ExtensionData>;
        let schemaVersion = currentData.schemaVersion || 0;

        let newExtensionData: ExtensionData = {
            ...defaultExtensionData,
            ...currentData,
            globalSettings: {
                ...defaultSettings,
                ...(currentData.globalSettings || {}),
            },
        };

        if (schemaVersion < 1) {
            schemaVersion = 1;
        }
        if (schemaVersion === 1) {
            const currentIgnored = newExtensionData.ignoredElements || {};
            const ytIgnored = currentIgnored["www.youtube.com"] || [];
            if (!ytIgnored.includes("yt-thumbnail-view-model")) {
                currentIgnored["www.youtube.com"] = [
                    ...ytIgnored,
                    "yt-thumbnail-view-model",
                ];
            }
            newExtensionData.ignoredElements = currentIgnored;
            schemaVersion = 2;
        }
        if (schemaVersion === 2) {
            const currentIgnored = {
                ...(newExtensionData.ignoredElements || {}),
            };
            const ytIgnored = [...(currentIgnored["www.youtube.com"] || [])];
            const youtubeDefaults = [
                "YT-MULTI-PAGE-MENU-SECTION-RENDERER",
                "YT-CONTEXTUAL-SHEET-LAYOUT",
                "YTD-LIVE-CHAT-FRAME",
                "YTD-GUIDE-RENDERER",
                ".ytSearchboxComponentSuggestionsContainerScrollable",
                ".ytd-popup-container",
                ".ytp-settings-menu",
                ".yt-live-chat-renderer",
            ];
            for (const item of youtubeDefaults) {
                if (!ytIgnored.includes(item)) {
                    ytIgnored.push(item);
                }
            }
            currentIgnored["www.youtube.com"] = ytIgnored;
            newExtensionData.ignoredElements = currentIgnored;
            schemaVersion = 3;
        }
        if (schemaVersion === 3) {
            const currentRules = { ...(newExtensionData.customRules || {}) };
            const ytMusicRules = currentRules["music.youtube.com"] || [];
            const hasRule = ytMusicRules.some(
                (rule) => rule.name === "YouTube Music Player",
            );
            if (!hasRule) {
                currentRules["music.youtube.com"] = [
                    ...ytMusicRules,
                    {
                        name: "YouTube Music Player",
                        videoQuerySelector: "video",
                        displayQuerySelector: "ytmusic-player",
                        scrollInteractibleQuerySelector: [
                            "ytmusic-player-bar",
                            "ytmusic-player",
                        ],
                    },
                ];
            }
            newExtensionData.customRules = currentRules;
            schemaVersion = 4;
        }
        if (schemaVersion === 4) {
            newExtensionData.ignoredElements["www.youtube.com"].push(
                ".ytp-ce-covering-overlay",
            );
            schemaVersion = 5;
        }
        if (schemaVersion === 5) {
            newExtensionData.customOverlays = {
                "Hearts": {
                    "images": [
                    {
                        "name": "0",
                        "url": "https://i.imgur.com/iXt9YZ5.png"
                    },
                    {
                        "name": "1",
                        "url": "https://i.imgur.com/41qfm6M.png"
                    },
                    {
                        "name": "2",
                        "url": "https://i.imgur.com/d2AWhtv.png"
                    },
                    {
                        "name": "3",
                        "url": "https://i.imgur.com/lCCu8yp.png"
                    },
                    {
                        "name": "4",
                        "url": "https://i.imgur.com/1mbLmQv.png"
                    },
                    {
                        "name": "5",
                        "url": "https://i.imgur.com/seAmD7m.png"
                    },
                    {
                        "name": "6",
                        "url": "https://i.imgur.com/p1bfreS.png"
                    },
                    {
                        "name": "7",
                        "url": "https://i.imgur.com/jcCygIj.png"
                    },
                    {
                        "name": "8",
                        "url": "https://i.imgur.com/OguJySS.png"
                    },
                    {
                        "name": "9",
                        "url": "https://i.imgur.com/gWnVHKF.png"
                    },
                    {
                        "name": "10",
                        "url": "https://i.imgur.com/ioiFnep.png"
                    }
                    ],
                    "frames": [
                        0,
                        1,
                        2,
                        3,
                        4,
                        5,
                        6,
                        7,
                        8,
                        9,
                        10
                    ]
                },
                "Cat": {
                    "images": [
                    {
                        "name": "Closed",
                        "url": "https://i.imgur.com/DDnQcL8.png"
                    },
                    {
                        "name": "Open",
                        "url": "https://i.imgur.com/YFiCHwg.png"
                    }
                    ],
                    "frames": [
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1,
                        0,
                        1
                    ]
                },
                "Signal": {
                    "images": [
                    {
                        "name": "Image #1",
                        "url": "https://i.imgur.com/im3JNTb.png"
                    },
                    {
                        "name": "Image #2",
                        "url": "https://i.imgur.com/CGwsdxa.png"
                    },
                    {
                        "name": "Image #3",
                        "url": "https://i.imgur.com/gi7H7Dy.png"
                    },
                    {
                        "name": "Image #4",
                        "url": "https://i.imgur.com/OoQxtLL.png"
                    },
                    {
                        "name": "Image #5",
                        "url": "https://i.imgur.com/wKvZn5o.png"
                    }
                    ],
                    "frames": [
                        0,
                        1,
                        2,
                        3,
                        4
                    ]
                }
            };
            schemaVersion = 6;
        }
        if (schemaVersion === 6) {
            // Hotkeys used to be settable to any key, but are now limited to
            // mouse buttons and modifier keys (the allowed sets are declared
            // per setting via allowedKeys/allowMouse45 in HotkeyPage/MiscPage
            // and mirrored in HotkeyDropdown). Reset only hotkeys that are
            // no longer allowed; legal settings are kept as they are.
            const hotkeyKeys = [
                "modifierKey",
                "alternateVolumeIncrementHotkey",
                "toggleMuteKey",
                "togglePauseKey",
            ] as const;
            const allowedHotkeys: Record<string, string[]> = {
                modifierKey: [
                    "Left Mouse",
                    "Middle Mouse",
                    "Right Mouse",
                    "Mouse 4",
                    "Mouse 5",
                    "Shift",
                    "Alt",
                    "Control",
                ],
                alternateVolumeIncrementHotkey: [
                    "Left Mouse",
                    "Middle Mouse",
                    "Right Mouse",
                    "Mouse 4",
                    "Mouse 5",
                    "Shift",
                    "Alt",
                    "Control",
                ],
                toggleMuteKey: ["Left Mouse", "Middle Mouse", "Right Mouse"],
                togglePauseKey: ["Left Mouse", "Middle Mouse", "Right Mouse"],
            };

            const sanitizeHotkeys = <T extends Partial<Settings>>(
                settings: T,
            ): T => {
                const sanitized: Partial<Settings> = { ...settings };
                for (const key of hotkeyKeys) {
                    const value = sanitized[key];
                    if (
                        typeof value === "string" &&
                        !allowedHotkeys[key].includes(value)
                    ) {
                        sanitized[key] = defaultSettings[key];
                    }
                }
                return sanitized as T;
            };

            newExtensionData.globalSettings = sanitizeHotkeys(
                newExtensionData.globalSettings,
            );
            const sanitizedOverrides: Record<string, Partial<Settings>> = {};
            for (const domain of Object.keys(newExtensionData.domainOverrides)) {
                sanitizedOverrides[domain] = sanitizeHotkeys(
                    newExtensionData.domainOverrides[domain],
                );
            }
            newExtensionData.domainOverrides = sanitizedOverrides;
            schemaVersion = 7;
        }
        if (schemaVersion === 7) {
            // Ignore YouTube Music popup elements (the listbox and the
            // add-to-playlist renderer) so scrolling over them doesn't
            // hijack the volume. Added for users who don't have them yet.
            const currentIgnored = {
                ...(newExtensionData.ignoredElements || {}),
            };
            const ytmusicIgnored = [
                ...(currentIgnored["music.youtube.com"] || []),
            ];
            const ytmusicDefaults = [
                "tp-yt-paper-listbox.style-scope",
                "ytmusic-add-to-playlist-renderer.style-scope",
            ];
            for (const item of ytmusicDefaults) {
                if (!ytmusicIgnored.includes(item)) {
                    ytmusicIgnored.push(item);
                }
            }
            currentIgnored["music.youtube.com"] = ytmusicIgnored;
            newExtensionData.ignoredElements = currentIgnored;
            schemaVersion = 8;
        }

        newExtensionData.schemaVersion = schemaVersion;
        await browser.storage.sync.set({ extensionData: newExtensionData });
    }
    await updateExtensionBadge();
    await registerCorsRule();
});

// Also update badge on startup and whenever storage changes
browser.runtime.onStartup?.addListener(async () => {
    updateExtensionBadge();
    await registerCorsRule();
});

browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && changes.extensionData) {
        updateExtensionBadge();
    }
});

// Run check when background script initializes
updateExtensionBadge();
registerCorsRule();

// Open popup in a standalone window on request
browser.runtime.onMessage.addListener((message: any) => {
    if (message?.type === "OPEN_POPUP_WINDOW") {
        const manifest = browser.runtime.getManifest();
        const popupPath =
            (manifest.action as any)?.default_popup ||
            (manifest as any).browser_action?.default_popup ||
            "popup.html";
        browser.windows.create({
            url: browser.runtime.getURL(popupPath),
            type: "popup",
            width: 320,
            height: 500,
        });
    }
});
