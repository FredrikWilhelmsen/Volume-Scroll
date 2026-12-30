import { Settings, defaultSettings, logElement } from "./types";

let utilSettings: Settings = defaultSettings;
let logList: logElement[] = [];

export let manualMouse4Pressed = false;
export let manualMouse5Pressed = false;

export const setManualMouse4Pressed = (val: boolean) => manualMouse4Pressed = val;
export const setManualMouse5Pressed = (val: boolean) => manualMouse5Pressed = val;

// Fallback user-interaction tracking for browsers without the UserActivation
// API (e.g. Firefox < 120). The controller marks interaction whenever it
// observes an input event, so hasUserInteracted() stays accurate even when
// navigator.userActivation is unavailable.
let fallbackUserInteracted = false;

export const markUserInteraction = (): void => {
    fallbackUserInteracted = true;
};

/**
 * Returns whether the user has interacted with the page (clicked, pressed a
 * key, touched the screen, etc.). Prefers the browser's UserActivation API
 * and falls back to manually tracked input events when it is unavailable.
 */
export const hasUserInteracted = (): boolean => {
    return navigator.userActivation
        ? navigator.userActivation.hasBeenActive === true
        : fallbackUserInteracted;
};

// Updates the settings used by the utility functions (e.g. for debug logging)
export const setUtilSettings = (settings: Settings) => {
    utilSettings = settings;
};

// Returns the current accumulated log list
export const getLogList = () => logList;

// Adds a log entry manually (e.g. from postMessage relays)
export const addLog = (log: logElement) => {
    logList.push(log);
};

export const deepSanitize = (obj: any): any => {
    if (obj === null || typeof obj !== "object") {
        return obj;
    }

    if (obj instanceof HTMLElement) {
        return `<${obj.tagName.toLowerCase()}${obj.id ? ` id="${obj.id}"` : ""}${obj.className ? ` class="${obj.className}"` : ""}>`;
    }

    if (obj instanceof Event) {
        return `Event: ${obj.type}`;
    }

    if (Array.isArray(obj)) {
        return obj.map(deepSanitize);
    }

    const sanitizedObj: any = {};
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            sanitizedObj[key] = deepSanitize(obj[key]);
        }
    }
    return sanitizedObj;
};

export const debug = function (message: String, extra?: any): void {
    const sanitizedExtra = deepSanitize(extra);

    logList.push({ text: message, extra: sanitizedExtra });

    // If we are in an iframe, relay the log to the parent
    if (window.self !== window.top) {
        window.parent.postMessage({
            type: "VOLUME_LOG_RELAY",
            log: { text: `[Frame: ${window.location.hostname}] ${message}`, extra: sanitizedExtra }
        }, "*");
    }

    if (!utilSettings.doDebugLog) return;

    if (extra) {
        console.log("Volume Scroll: " + message, extra);
    }
    else {
        console.log("Volume Scroll: " + message);
    }
}

export const getMouseKey = (key: number): string | undefined => {
    switch (key) {
        case 0: return "Left Mouse";
        case 1: return "Middle Mouse";
        case 2: return "Right Mouse";
        case 3: return "Mouse 4";
        case 4: return "Mouse 5";
        default: return undefined;
    }
}

export const isHotkeyPressed = (e: MouseEvent | WheelEvent, hotkey: string): boolean => {
    switch (hotkey) {
        case "Left Mouse": return (e.buttons & 1) !== 0;
        case "Right Mouse": return (e.buttons & 2) !== 0;
        case "Middle Mouse": return (e.buttons & 4) !== 0;
        case "Mouse 4": return manualMouse4Pressed || (e.buttons & 8) !== 0;
        case "Mouse 5": return manualMouse5Pressed || (e.buttons & 16) !== 0;
        case "Shift": return e.shiftKey;
        case "Alt": return e.altKey;
        case "Control": return e.ctrlKey;
        default: return false;
    }
}

export const getFullscreenElement = (): Element | null => {
    return (
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement ||
        null
    );
};

export const isFullscreen = (): boolean => {
    return getFullscreenElement() != null;
};

export const findScrollableParent = (el: HTMLElement | null): HTMLElement | null => {
    while (el) {
        if (el.scrollHeight > el.clientHeight) {
            const overflow = window.getComputedStyle(el).overflowY;
            if (overflow === 'auto' || overflow === 'scroll') return el;
        }
        el = el.parentElement;
    }
    return null;
};

