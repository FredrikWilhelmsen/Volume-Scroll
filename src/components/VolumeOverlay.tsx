import React, { useState, useEffect } from "react";
import roboto400Woff2 from "url:@fontsource/roboto/files/roboto-latin-400-normal.woff2";
import roboto700Woff2 from "url:@fontsource/roboto/files/roboto-latin-700-normal.woff2";
import {
    Settings,
    OverlayType,
    CustomOverlay as CustomOverlayType,
} from "../types";
import { debug } from "../utils";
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
            `}</style>
            {renderOverlay()}
        </React.Fragment>
    );
};
