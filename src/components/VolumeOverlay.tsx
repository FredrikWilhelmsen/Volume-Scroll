import React, { useState, useEffect } from "react";
import roboto400Woff2 from "url:@fontsource/roboto/files/roboto-latin-400-normal.woff2";
import roboto700Woff2 from "url:@fontsource/roboto/files/roboto-latin-700-normal.woff2";
import {
    Settings,
    OverlayType,
    CustomOverlay as CustomOverlayType,
} from "../types";
import { debug, hasUserInteracted } from "../utils";
import { NumberOverlay } from "./overlays/NumberOverlay";
import { BarOverlay } from "./overlays/BarOverlay";
import { CircleOverlay } from "./overlays/CircleOverlay";
import { RetroBarOverlay } from "./overlays/RetroBarOverlay";
import { CustomOverlay } from "./overlays/CustomOverlay";
import { useDisplayTracking } from "../hooks/useDisplayTracking";

export interface VolumeOverlayProps {
    type: OverlayType;
    volume: number;
    mouseX: number;
    mouseY: number;
    isMuted?: boolean;
    isPaused?: boolean;
    settings: Settings;
    customOverlays?: Record<string, CustomOverlayType>;
    animationKey: number;
    playerRect?: DOMRect;
    parentRect?: DOMRect;
    displayElement?: HTMLElement;
    containerElement?: HTMLElement;
    isPaid: boolean;
    /** Whether the user has interacted with the page (clicked, pressed a
     *  key, etc.) at the time this overlay was rendered. Audio changes are
     *  blocked by the browser until then, so overlays show a warning. */
    userActivated: boolean;
}

export const VolumeOverlay: React.FC<VolumeOverlayProps> = ({
    type,
    volume,
    mouseX,
    mouseY,
    isMuted,
    isPaused,
    settings,
    customOverlays,
    animationKey,
    playerRect,
    parentRect,
    displayElement,
    containerElement,
    isPaid,
    userActivated,
}) => {
    const [lastMuteStickyTime, setLastMuteStickyTime] = useState(0);
    const [lastMuteStickyType, setLastMuteStickyType] =
        useState<OverlayType | null>(null);
    const [lastPauseStickyTime, setLastPauseStickyTime] = useState(0);
    const [lastPauseStickyType, setLastPauseStickyType] =
        useState<OverlayType | null>(null);

    const [refreshCount, setRefreshCount] = useState(0);
    const volumeDisplay = Math.round(volume);
    const currentIsMuted = isMuted || volumeDisplay === 0;

    // While the interaction warning is up, keep re-checking the user's
    // activation state so the warning can disappear as soon as the user
    // interacts with the page. Without this, no new scroll/mute event would
    // arrive to re-render the overlay (e.g. persistent overlays with
    // overlayDuration 0 would keep showing a stale warning).
    useEffect(() => {
        if (userActivated) return;
        const pollId = window.setInterval(() => {
            if (hasUserInteracted()) {
                window.clearInterval(pollId);
                setRefreshCount((prev) => prev + 1);
            }
        }, 300);
        return () => window.clearInterval(pollId);
    }, [userActivated]);

    // Audio changes are blocked until the user interacts with the page, so
    // overlays surface a warning while activation is still pending.
    const showWarning = !userActivated && !hasUserInteracted();

    useEffect(() => {
        if (type === "unmute" || type === "mute") {
            setLastMuteStickyTime(Date.now());
            setLastMuteStickyType(type);
        }

        if (type === "pause" || type === "play") {
            setLastPauseStickyTime(Date.now());
            setLastPauseStickyType(type);
        }
    }, [type, animationKey, currentIsMuted]);

    const stickyDuration =
        settings.overlayDuration === 0 ? 2000 : settings.overlayDuration;
    const isMuteSticky =
        lastMuteStickyTime !== 0 &&
        Date.now() - lastMuteStickyTime < stickyDuration;
    const isPauseSticky =
        lastPauseStickyTime !== 0 &&
        Date.now() - lastPauseStickyTime < stickyDuration;

    useEffect(() => {
        const now = Date.now();
        const timers: any[] = [];

        if (isMuteSticky && settings.overlayDuration === 0) {
            const remaining = stickyDuration - (now - lastMuteStickyTime);
            timers.push(
                setTimeout(
                    () => setRefreshCount((prev) => prev + 1),
                    remaining + 50,
                ),
            );
        }

        if (isPauseSticky && settings.overlayDuration === 0) {
            const remaining = stickyDuration - (now - lastPauseStickyTime);
            timers.push(
                setTimeout(
                    () => setRefreshCount((prev) => prev + 1),
                    remaining + 50,
                ),
            );
        }

        return () => timers.forEach(clearTimeout);
    }, [
        isMuteSticky,
        isPauseSticky,
        lastMuteStickyTime,
        lastPauseStickyTime,
        stickyDuration,
        settings.overlayDuration,
    ]);

    // Only the styles that anchor to the mouse ignore display tracking;
    // bar/retro styles always derive their geometry from the display element.
    const usesMousePosition =
        (settings.overlayStyle === "number" ||
            settings.overlayStyle === "circle" ||
            settings.overlayStyle === "custom") &&
        settings.overlayPosition === "mouse";

    const displayTrackingMs =
        settings.overlayDuration === 0 ? 0 : settings.overlayDuration + 500;

    const trackedRects = useDisplayTracking(displayElement, {
        enabled: !usesMousePosition,
        trackingMs: displayTrackingMs,
        resetKey: animationKey,
        containerElement,
    });

    // Use the live rect pair when tracking is active, otherwise fall back to
    // the snapshots taken by the handler at event time. The pair is switched
    // atomically so live and snapshot rects are never mixed.
    const trackedPair =
        trackedRects.playerRect !== null && trackedRects.parentRect !== null
            ? { player: trackedRects.playerRect, parent: trackedRects.parentRect }
            : null;
    const playerRectToUse = trackedPair?.player ?? playerRect;
    const parentRectToUse = trackedPair?.parent ?? parentRect;

    const fadeStartPercentage =
        settings.overlayDuration > 250
            ? Math.round(
                  ((settings.overlayDuration - 250) /
                      settings.overlayDuration) *
                      100,
              )
            : 0;

    const renderOverlay = () => {
        if (settings.overlayStyle === "bar") {
            return (
                <BarOverlay
                    volume={volume}
                    mouseX={mouseX}
                    mouseY={mouseY}
                    settings={settings}
                    animationKey={animationKey}
                    fadeStartPercentage={fadeStartPercentage}
                    playerRect={playerRectToUse}
                    parentRect={parentRectToUse}
                    isMuteSticky={isMuteSticky}
                    lastMuteStickyType={lastMuteStickyType}
                    isPauseSticky={isPauseSticky}
                    lastPauseStickyType={lastPauseStickyType}
                    showWarning={showWarning}
                />
            );
        }

        if (settings.overlayStyle === "circle") {
            return (
                <CircleOverlay
                    volume={volume}
                    mouseX={mouseX}
                    mouseY={mouseY}
                    settings={settings}
                    animationKey={animationKey}
                    fadeStartPercentage={fadeStartPercentage}
                    playerRect={playerRectToUse}
                    parentRect={parentRectToUse}
                    isMuteSticky={isMuteSticky}
                    lastMuteStickyType={lastMuteStickyType}
                    isPauseSticky={isPauseSticky}
                    lastPauseStickyType={lastPauseStickyType}
                    showWarning={showWarning}
                />
            );
        }

        if (settings.overlayStyle === "retro") {
            return (
                <RetroBarOverlay
                    volume={volume}
                    mouseX={mouseX}
                    mouseY={mouseY}
                    settings={settings}
                    animationKey={animationKey}
                    fadeStartPercentage={fadeStartPercentage}
                    playerRect={playerRectToUse}
                    parentRect={parentRectToUse}
                    isMuteSticky={isMuteSticky}
                    lastMuteStickyType={lastMuteStickyType}
                    isPauseSticky={isPauseSticky}
                    lastPauseStickyType={lastPauseStickyType}
                    showWarning={showWarning}
                />
            );
        }

        const hasSelectedCustomOverlay =
            Boolean(settings.customOverlay) &&
            Boolean(customOverlays?.[settings.customOverlay]);

        if (settings.overlayStyle === "custom") {
            if (hasSelectedCustomOverlay) {
                if (isPaid) {
                    return (
                        <CustomOverlay
                            volume={volume}
                            mouseX={mouseX}
                            mouseY={mouseY}
                            settings={settings}
                            customOverlays={customOverlays}
                            animationKey={animationKey}
                            fadeStartPercentage={fadeStartPercentage}
                            playerRect={playerRectToUse}
                            parentRect={parentRectToUse}
                            isMuteSticky={isMuteSticky}
                            lastMuteStickyType={lastMuteStickyType}
                            isPauseSticky={isPauseSticky}
                            lastPauseStickyType={lastPauseStickyType}
                            showWarning={showWarning}
                        />
                    );
                }
                else {
                    debug("[ExtPay] Custom overlay chosen, but user has not paid. Defaulting to NumberOverlay");
                }
            }
            else {
                debug(
                    `Custom overlay "${settings.customOverlay}" not found or none selected. Defaulting to NumberOverlay.`,
                    {
                        customOverlay: settings.customOverlay,
                        availableOverlays: customOverlays
                            ? Object.keys(customOverlays)
                            : [],
                    },
                );
            }
        }

        return (
            <NumberOverlay
                volume={volume}
                mouseX={mouseX}
                mouseY={mouseY}
                settings={settings}
                animationKey={animationKey}
                fadeStartPercentage={fadeStartPercentage}
                playerRect={playerRectToUse}
                parentRect={parentRectToUse}
                isMuteSticky={isMuteSticky}
                lastMuteStickyType={lastMuteStickyType}
                isPauseSticky={isPauseSticky}
                lastPauseStickyType={lastPauseStickyType}
                showWarning={showWarning}
            />
        );
    };

    return (
        <React.Fragment>
            <style>{`
                @font-face {
                    font-family: 'Roboto';
                    font-style: normal;
                    font-weight: 400;
                    font-display: block;
                    src: url('${roboto400Woff2}') format('woff2');
                }
                @font-face {
                    font-family: 'Roboto';
                    font-style: normal;
                    font-weight: 700;
                    font-display: block;
                    src: url('${roboto700Woff2}') format('woff2');
                }
                :host {
                    all: initial;
                }
                * {
                    box-sizing: border-box;
                    font-family: 'Roboto', sans-serif !important;
                    -webkit-font-smoothing: antialiased;
                    -moz-osx-font-smoothing: grayscale;
                }
                .volumeScrollInteractionWarning {
                    position: relative;
                    /* The overlay root disables pointer events so it never
                     * interferes with the page; the warning opts back in so
                     * its hover tooltip works and clicking it counts as the
                     * page interaction the user is being asked to perform. */
                    pointer-events: auto;
                    font-weight: bold !important;
                    text-align: center;
                    /* Keep the warning text on a single line. */
                    white-space: nowrap;
                    line-height: 1.3;
                }
                .volumeScrollInteractionWarningTooltip {
                    position: absolute;
                    left: 50%;
                    transform: translateX(-50%);
                    /* disableInteractive: display only, so the tooltip never
                     * blocks clicks on the page underneath it. */
                    pointer-events: none;
                }
                .volumeScrollInteractionWarningTooltipInner {
                    display: block;
                    max-width: 300px;
                    padding: 4px 8px;
                    border-radius: 4px;
                    background-color: rgba(97, 97, 97, 0.92);
                    color: #fff;
                    font-weight: 500;
                    line-height: 1.4;
                    /* The warning stays on one line; the tooltip wraps. */
                    white-space: normal;
                    overflow-wrap: break-word;
                    word-wrap: break-word;
                    /* Grow's hidden state: opacity 0 + scale(0.75, 0.5625). */
                    opacity: 0;
                    transform: scale(0.75, 0.5625);
                    transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1) 0ms,
                        transform 133ms cubic-bezier(0.4, 0, 0.2, 1) 0ms;
                }
                .volumeScrollInteractionWarning:hover .volumeScrollInteractionWarningTooltipInner {
                    opacity: 1;
                    transform: none;
                    /* MUI Tooltip's enterDelay: 100ms before it appears;
                     * it hides immediately on hover-out (leaveDelay 0). */
                    transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1) 100ms,
                        transform 133ms cubic-bezier(0.4, 0, 0.2, 1) 100ms;
                }
                /* While the pointer is over the interaction warning, freeze
                 * its fade animation so the warning doesn't fade out from
                 * under the cursor. It resumes (and finishes fading) once
                 * the hover ends. The warning carries the fade animation
                 * itself (the overlay roots no longer animate), so the
                 * overlay content fades away on schedule even while the
                 * warning is being hovered. !important beats the inline
                 * animation shorthand. */
                .volumeScrollInteractionWarning:hover {
                    animation-play-state: paused !important;
                }
            `}</style>
            {renderOverlay()}
        </React.Fragment>
    );
};
