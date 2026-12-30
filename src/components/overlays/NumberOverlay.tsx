import React from "react";
import { Settings, OverlayType } from "../../types";
import { MutedIcon, UnmutedIcon, PlayIcon, PauseIcon } from "./Icons";
import {
    InteractionWarning,
    getInteractionWarningPlacement,
} from "./InteractionWarning";

export interface NumberOverlayProps {
    volume: number;
    mouseX: number;
    mouseY: number;
    settings: Settings;
    animationKey: number;
    fadeStartPercentage: number;
    playerRect?: DOMRect;
    parentRect?: DOMRect;
    isMuteSticky: boolean;
    lastMuteStickyType: OverlayType | null;
    isPauseSticky: boolean;
    lastPauseStickyType: OverlayType | null;
    showWarning: boolean;
}

export const NumberOverlay: React.FC<NumberOverlayProps> = ({
    volume,
    mouseX,
    mouseY,
    settings,
    animationKey,
    fadeStartPercentage,
    playerRect,
    parentRect,
    isMuteSticky,
    lastMuteStickyType,
    isPauseSticky,
    lastPauseStickyType,
    showWarning,
}) => {
    const volumeDisplay = Math.round(volume);
    const warningPlacement = getInteractionWarningPlacement(settings);

    // When the warning stacks above/below the number, align both to the
    // edge the overlay is anchored to: left-aligned on the left side of
    // the player, right-aligned on the right side. Mouse following
    // overlays are centered on the cursor, so keep those centered.
    const alignItem =
        settings.overlayPosition === "mouse"
            ? "center"
            : settings.overlayXPos <= 50
              ? "flex-start"
              : "flex-end";

    let x = 0;
    let y = 0;

    if (settings.overlayPosition === "mouse") {
        x = mouseX - (parentRect?.left || 0);
        y = mouseY - (parentRect?.top || 0);
    } else if (playerRect && parentRect) {
        x =
            playerRect.left -
            parentRect.left +
            (playerRect.width / 100) * settings.overlayXPos;
        y =
            playerRect.top -
            parentRect.top +
            (playerRect.height / 100) * settings.overlayYPos;
    }

    const angle = settings.dutchAngleValue;
    const rotation = settings.useDutchAngle
        ? settings.overlayXPos <= 50
            ? ` rotate(${-angle}deg)`
            : ` rotate(${angle}deg)`
        : "";

    const renderContent = () => {
        const icons: React.ReactNode[] = [];

        // Handle Mute/Unmute state
        if (isMuteSticky && lastMuteStickyType) {
            const icon =
                lastMuteStickyType === "mute" ? (
                    <MutedIcon key="mute" />
                ) : (
                    <UnmutedIcon key="unmute" />
                );
            icons.push(icon);
        }

        // Handle Pause/Play state
        if (isPauseSticky && lastPauseStickyType) {
            const icon =
                lastPauseStickyType === "play" ? (
                    <PlayIcon key="play" />
                ) : (
                    <PauseIcon key="pause" />
                );
            icons.push(icon);
        }

        if (icons.length === 0) return volumeDisplay;

        return settings.overlayXPos <= 50 ? (
            <React.Fragment>
                {volumeDisplay} {settings.showMutePlayIcons && icons}
            </React.Fragment>
        ) : (
            <React.Fragment>
                {settings.showMutePlayIcons && icons} {volumeDisplay}
            </React.Fragment>
        );
    };

    return (
        <React.Fragment>
            <style>{`
                @keyframes volumeScrollFade {
                    0% { opacity: 1; }
                    ${fadeStartPercentage}% { opacity: 1; }
                    100% { opacity: 0; }
                }
                .volumeScrollOverlay {
                    font-family: Roboto, Arial, sans-serif !important;
                    font-weight: bold !important;
                    position: absolute !important;
                    visibility: visible !important;
                    z-index: 9999999 !important;
                    text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000 !important;
                    pointer-events: none;
                    /* No fade animation here: the content div carries it,
                     * so the stacked warning keeps its own fade and can
                     * hold while hovered after the content has faded. */

                    display: flex !important;
                    align-items: ${alignItem} !important;
                    gap: 0.25em !important;
                    /* Stack the interaction warning above/below the volume
                     * display when it is shown. */
                    flex-direction: ${showWarning ? "column" : "row"} !important;

                    transform: ${
                        settings.overlayPosition === "mouse"
                            ? `translate(-50%, -100%)${rotation}`
                            : `translate(${settings.overlayXPos <= 50 ? "0" : "-100%"}, ${settings.overlayYPos <= 50 ? "0" : "-100%"})${rotation}`
                    } !important;
                }
            `}</style>
            <div
                key={animationKey}
                className="volumeScrollOverlay"
                style={{
                    left: `${x}px`,
                    top: `${y}px`,
                    fontSize: `${settings.fontSize}px`,
                    color:
                        volume > 100
                            ? settings.boostedColor
                            : settings.overlayColor,
                }}
            >
                {showWarning && warningPlacement === "above" && (
                    <InteractionWarning
                        settings={settings}
                        placement={warningPlacement}
                    />
                )}
                {/* The background lives on the content div rather than the
                 * root, so the interaction warning stacked above/below it
                 * stays its own separate box instead of merging into one
                 * big background block with the volume display. */}
                <div
                    className="volumeScrollOverlayContent"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.25em",
                        backgroundColor: settings.useOverlayBackground
                            ? `rgba(30, 30, 30, ${settings.overlayBackgroundOpacity / 100})`
                            : "transparent",
                        padding: settings.useOverlayBackground
                            ? "0.1em 0.3em"
                            : "0",
                        borderRadius: "4px",
                        // Fade on the overlay's schedule; the root itself no
                        // longer animates, so the stacked warning keeps its
                        // own fade and can hold while hovered.
                        opacity: settings.overlayDuration === 0 ? 1 : 0,
                        animation:
                            settings.overlayDuration === 0
                                ? "none"
                                : `volumeScrollFade ${settings.overlayDuration}ms normal forwards`,
                    }}
                >
                    {renderContent()}
                </div>
                {showWarning && warningPlacement === "below" && (
                    <InteractionWarning
                        settings={settings}
                        placement={warningPlacement}
                    />
                )}
            </div>
        </React.Fragment>
    );
};
