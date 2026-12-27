import { useState, useEffect, useRef } from "react";

/**
 * Returns the display element's rect together with the overlay container's
 * positioning context rect, re-rendering only when either moves or resizes.
 * Both rects are measured on the same tick so the overlay stays anchored to
 * the player and remains in sync while the page scrolls.
 */
const DISPLAY_TRACK_EPSILON = 0.5;

export interface DisplayTrackingOptions {
    /** Disable tracking entirely (e.g. mouse-relative positioning) */
    enabled?: boolean;
    /** Stop tracking after this many milliseconds. 0 tracks indefinitely. */
    trackingMs?: number;
    /** Changing this restarts the tracking window (keyed on animationKey) */
    resetKey?: number;
    /** Overlay container element; its positioning context is tracked as the parent rect */
    containerElement?: HTMLElement | null;
}

export interface DisplayTrackingRects {
    playerRect: DOMRect | null;
    parentRect: DOMRect | null;
}

// The overlay div is positioned relative to the container's positioning
// context (nearest positioned ancestor, or body), mirroring the handler's
// parentRect measurement, so it has to be tracked alongside the player.
const getTrackingParent = (container: HTMLElement): Element =>
    container.offsetParent || document.body;

const rectsChanged = (rect: DOMRect, last: DOMRect | null): boolean =>
    last === null ||
    Math.abs(rect.left - last.left) > DISPLAY_TRACK_EPSILON ||
    Math.abs(rect.top - last.top) > DISPLAY_TRACK_EPSILON ||
    Math.abs(rect.width - last.width) > DISPLAY_TRACK_EPSILON ||
    Math.abs(rect.height - last.height) > DISPLAY_TRACK_EPSILON;

export const useDisplayTracking = (
    element: HTMLElement | null | undefined,
    options: DisplayTrackingOptions = {},
): DisplayTrackingRects => {
    const {
        enabled = true,
        trackingMs = 0,
        resetKey = 0,
        containerElement,
    } = options;
    const [rects, setRects] = useState<DisplayTrackingRects>({
        playerRect: null,
        parentRect: null,
    });
    const lastPlayerRectRef = useRef<DOMRect | null>(null);
    const lastParentRectRef = useRef<DOMRect | null>(null);
    const rafIdRef = useRef<number | null>(null);
    const startTimeRef = useRef<number>(0);

    useEffect(() => {
        if (!enabled || !element || !containerElement) return;
        if (!element.isConnected || !containerElement.isConnected) return;

        startTimeRef.current = performance.now();

        // Seed both baseline rects so the first tick has something to compare
        // against, and sync them into state so a restarted window (new volume
        // event) never renders from stale rects left over by a previous one.
        const seededPlayerRect = element.getBoundingClientRect();
        const seededParentRect = getTrackingParent(
            containerElement,
        ).getBoundingClientRect();
        lastPlayerRectRef.current = seededPlayerRect;
        lastParentRectRef.current = seededParentRect;
        setRects({ playerRect: seededPlayerRect, parentRect: seededParentRect });

        const tick = () => {
            const now = performance.now();
            if (trackingMs > 0 && now - startTimeRef.current >= trackingMs) {
                // Overlay has finished fading out; stop tracking.
                rafIdRef.current = null;
                return;
            }
            if (!element.isConnected || !containerElement.isConnected) {
                // Elements removed from the DOM; keep the last known rects.
                rafIdRef.current = null;
                return;
            }

            const playerRect = element.getBoundingClientRect();
            const parentRect = getTrackingParent(
                containerElement,
            ).getBoundingClientRect();
            const changed =
                rectsChanged(playerRect, lastPlayerRectRef.current) ||
                rectsChanged(parentRect, lastParentRectRef.current);

            if (changed) {
                // Update both refs and state together so the pair is never mixed.
                lastPlayerRectRef.current = playerRect;
                lastParentRectRef.current = parentRect;
                setRects({ playerRect, parentRect });
            }
            rafIdRef.current = requestAnimationFrame(tick);
        };

        rafIdRef.current = requestAnimationFrame(tick);

        return () => {
            if (rafIdRef.current !== null) {
                cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = null;
            }
        };
    }, [element, containerElement, enabled, trackingMs, resetKey]);

    return rects;
};