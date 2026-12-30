import React from "react";
import { Settings, OverlayType } from "../../types";
import { MutedIcon, UnmutedIcon, PlayIcon, PauseIcon } from "./Icons";
import {
    InteractionWarning,
    getInteractionWarningPlacement,
} from "./InteractionWarning";

export interface CircleOverlayProps {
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

export const CircleOverlay: React.FC<CircleOverlayProps> = ({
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
    const warningPlacement = getInteractionWarningPlacement(settings);

    // Sizing calculations for the progress circle
    const size = Math.max(60, settings.fontSize * 2.8);
    const strokeWidth = size * 0.08;
    const center = size / 2;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    // Outer background sizing and padding
    const padding = settings.useOverlayBackground
        ? Math.max(8, settings.fontSize * 0.4)
        : 0;
    const containerSize = size + padding * 2;

    // The circle stays centered on its anchor point; instead of centering
    // the warning over it, line the warning's near edge up with the
    // circle's near edge so it doesn't stick out past the player on the
    // side the circle sits on. Mouse-following circles keep the warning
    // centered. The shift is (stackWidth - circleWidth) / 2, written as a
    // percentage of the warning's own width (100% in translateX refers to
    // the element's own border box) so no text measuring is needed.
    const warningAlignStyle =
        settings.overlayPosition === "mouse"
            ? undefined
            : {
                  transform:
                      settings.overlayXPos <= 50
                          ? `translateX(calc((100% - ${containerSize}px) / 2))`
                          : `translateX(calc((100% - ${containerSize}px) * -0.5))`,
              };

    // Coordinate calculation (matching NumberOverlay)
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

    // Clamp coordinates within the video player bounds, taking circle size into consideration
    if (playerRect && parentRect) {
        const halfSize = containerSize / 2;
        const playerLeftRel = playerRect.left - parentRect.left;
        const playerTopRel = playerRect.top - parentRect.top;

        if (playerRect.width < containerSize) {
            x = playerLeftRel + playerRect.width / 2;
        } else {
            const minX = playerLeftRel + halfSize;
            const maxX = playerLeftRel + playerRect.width - halfSize;
            x = Math.max(minX, Math.min(x, maxX));
        }

        if (playerRect.height < containerSize) {
            y = playerTopRel + playerRect.height / 2;
        } else {
            const minY = playerTopRel + halfSize;
            const maxY = playerTopRel + playerRect.height - halfSize;
            y = Math.max(minY, Math.min(y, maxY));
        }
    }

    const angle = settings.dutchAngleValue;
    const rotation = settings.useDutchAngle
        ? settings.overlayXPos <= 50
            ? ` rotate(${-angle}deg)`
            : ` rotate(${angle}deg)`
        : "";

    // Volume progression calculations
    const normalPercent = Math.min(volume, 100);
    const normalOffset = circumference - (normalPercent / 100) * circumference;

    const boostPercent =
        volume > 100
            ? ((volume - 100) / (settings.volumeBoostAmount - 100)) * 100
            : 0;
    const boostOffset =
        circumference - (Math.min(boostPercent, 100) / 100) * circumference;

    // Background color determination
    const backgroundColor = settings.useOverlayBackground
        ? `rgba(30, 30, 30, ${settings.overlayBackgroundOpacity / 100})`
        : "transparent";

    // Gather active icons
    const icons: React.ReactNode[] = [];
    if (isMuteSticky && lastMuteStickyType) {
        icons.push(
            lastMuteStickyType === "mute" ? (
                <MutedIcon key="mute" />
            ) : (
                <UnmutedIcon key="unmute" />
            ),
        );
    }
    if (isPauseSticky && lastPauseStickyType) {
        icons.push(
            lastPauseStickyType === "play" ? (
                <PlayIcon key="play" />
            ) : (
                <PauseIcon key="pause" />
            ),
        );
    }

    return (
        <React.Fragment>
            <style>{`
                @keyframes volumeScrollFade {
                    0% { opacity: 1; }
                    ${fadeStartPercentage}% { opacity: 1; }
                    100% { opacity: 0; }
                }
                .volumeScrollCircleOverlay {
                    position: absolute !important;
                    visibility: visible !important;
                    z-index: 9999999 !important;
                    pointer-events: none;
                    /* No fade animation here: the circle container carries
                     * it, so the stacked warning keeps its own fade and can
                     * hold while hovered after the content has faded. */

                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    /* Stack the interaction warning above/below the circle
                     * when it is shown. */
                    flex-direction: ${showWarning ? "column" : "row"} !important;

                    /* Centered translate for symmetrical alignment */
                    transform: translate(-50%, -50%)${rotation} !important;
                }
                .volumeScrollCircleContainer {
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-sizing: border-box;
                }
                .volumeScrollCircleInner {
                    position: absolute;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    color: ${volume > 100 ? settings.boostedColor : settings.overlayColor};
                }
                .volumeScrollCircleInnerIcons {
                    display: flex;
                    gap: 6px;
                    line-height: 1;
                    align-items: center;
                    justify-content: center;
                }
            `}</style>
            <div
                key={animationKey}
                className="volumeScrollCircleOverlay"
                style={{
                    left: `${x}px`,
                    top: `${y}px`,
                }}
            >
                {showWarning && warningPlacement === "above" && (
                    <InteractionWarning
                        settings={settings}
                        placement={warningPlacement}
                        style={warningAlignStyle}
                    />
                )}
                <div
                    className="volumeScrollCircleContainer"
                    style={{
                        width: `${containerSize}px`,
                        height: `${containerSize}px`,
                        backgroundColor: backgroundColor,
                        borderRadius: "50%",
                        padding: `${padding}px`,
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
                    <svg
                        width={size}
                        height={size}
                        style={{ transform: "rotate(-90deg)" }} // Starts progression from 12 o'clock
                    >
                        {/* Background track circle (faint path indicating total span) */}
                        <circle
                            cx={center}
                            cy={center}
                            r={radius}
                            fill="none"
                            stroke={settings.overlayColor}
                            strokeOpacity={0.15}
                            strokeWidth={strokeWidth}
                        />

                        {/* Normal Volume Ring */}
                        <circle
                            cx={center}
                            cy={center}
                            r={radius}
                            fill="none"
                            stroke={settings.overlayColor}
                            strokeWidth={strokeWidth}
                            strokeDasharray={circumference}
                            strokeDashoffset={normalOffset}
                            strokeLinecap="round"
                            style={{
                                transition: "stroke-dashoffset 0.1s ease-out",
                            }}
                        />

                        {/* Boost Volume Ring */}
                        {volume > 100 && (
                            <circle
                                cx={center}
                                cy={center}
                                r={radius}
                                fill="none"
                                stroke={settings.boostedColor}
                                strokeWidth={strokeWidth}
                                strokeDasharray={circumference}
                                strokeDashoffset={boostOffset}
                                strokeLinecap="round"
                                style={{
                                    transition:
                                        "stroke-dashoffset 0.1s ease-out",
                                }}
                            />
                        )}
                    </svg>

                    {/* Centered content block containing icons and/or numeric value */}
                    <div
                        className="volumeScrollCircleInner"
                        style={{
                            width: `${size - strokeWidth * 2.5}px`,
                            height: `${size - strokeWidth * 2.5}px`,
                        }}
                    >
                        {settings.showNumericValue && (
                            <div
                                style={{
                                    fontWeight: "bold",
                                    fontFamily: "Roboto, Arial, sans-serif",
                                    textShadow:
                                        "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000",
                                    color:
                                        volume > 100
                                            ? settings.boostedColor
                                            : settings.overlayColor,
                                    fontSize: `${settings.fontSize * 0.85}px`,
                                    lineHeight: 1,
                                    marginBottom:
                                        icons.length > 0 ? "4px" : "0px",
                                }}
                            >
                                {Math.round(volume)}
                            </div>
                        )}
                        {icons.length > 0 && (
                            <div
                                className="volumeScrollCircleInnerIcons"
                                style={{
                                    fontSize: `${settings.fontSize}px`,
                                }}
                            >
                                {settings.showMutePlayIcons && icons}
                            </div>
                        )}
                    </div>
                </div>
                {showWarning && warningPlacement === "below" && (
                    <InteractionWarning
                        settings={settings}
                        placement={warningPlacement}
                        style={warningAlignStyle}
                    />
                )}
            </div>
        </React.Fragment>
    );
};
