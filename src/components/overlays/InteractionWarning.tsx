import React from "react";
import { Settings } from "../../types";

export type InteractionWarningPlacement = "above" | "below";

const WARNING_TEXT = "Interact with the page to enable Volume Scroll";
const TOOLTIP_TEXT =
    "The browser requires user interaction to auto-play videos with audio. " +
    "Click anywhere on the page to allow scrolling to take effect.";

/**
 * Decides whether the interaction warning should be placed above or below
 * the main overlay. Bar styles anchor to a video edge, so the warning goes
 * below a bottom bar and above every other side. Mouse-following overlays
 * are centered on the cursor, so their warning always sits above them.
 * Other styles anchor to overlayYPos: top half of the video gets the
 * warning above, bottom half below.
 */
export const getInteractionWarningPlacement = (
    settings: Settings,
): InteractionWarningPlacement => {
    if (settings.overlayStyle === "bar" || settings.overlayStyle === "retro") {
        return settings.overlayBarSide === "bottom" ? "below" : "above";
    }
    if (settings.overlayPosition === "mouse") return "above";
    return settings.overlayYPos <= 50 ? "above" : "below";
};

export interface InteractionWarningProps {
    settings: Settings;
    /** Where the warning sits relative to the main overlay. Also controls
     *  which side the hover tooltip expands toward (away from the overlay). */
    placement: InteractionWarningPlacement;
    /** Extra styles for standalone placement (positioning, fade animation). */
    style?: React.CSSProperties;
}

export const InteractionWarning: React.FC<InteractionWarningProps> = ({
    settings,
    placement,
    style,
}) => {
    // A little smaller than the main overlay text, and kept to a single
    // line (white-space: nowrap in the shared warning CSS).
    const fontSize = Math.max(10, Math.round(settings.fontSize * 0.4));
    const tooltipFontSize = Math.max(10, Math.round(settings.fontSize * 0.35));

    const overlayBackground = settings.useOverlayBackground
        ? `rgba(30, 30, 30, ${settings.overlayBackgroundOpacity / 100})`
        : "transparent";

    return (
        <div
            className="volumeScrollInteractionWarning"
            style={{
                color: settings.overlayColor,
                fontSize: `${fontSize}px`,
                textShadow:
                    "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000",
                // The warning is always its own little box with its own
                // background, so it never merges with the overlay's
                // background block (it turns transparent when the overlay
                // background setting is off).
                backgroundColor: overlayBackground,
                padding: "0.2em 0.4em",
                borderRadius: "4px",
                // Carry the fade animation ourselves rather than inheriting
                // the overlay root's: the warning can then stay visible
                // while hovered even after the overlay content has faded
                // away — the same arrangement the standalone vertical-bar
                // warnings use.
                opacity: settings.overlayDuration === 0 ? 1 : 0,
                animation:
                    settings.overlayDuration === 0
                        ? "none"
                        : `volumeScrollFade ${settings.overlayDuration}ms normal forwards`,
                ...style,
            }}
        >
            <span className="volumeScrollInteractionWarningText">
                {WARNING_TEXT}
            </span>
            {/* Hover tooltip replicating MUI's Tooltip (the popup's tooltip):
                * the outer span handles positioning (like MUI's Popper), the
                * inner span carries the Grow-style fade + scale animation and
                * the grey-box styling. The transform origin points away from
                * the warning so the tooltip grows outward, as MUI does per
                * placement. */}
            <span
                className="volumeScrollInteractionWarningTooltip"
                style={
                    placement === "above"
                        ? { bottom: "calc(100% + 8px)" }
                        : { top: "calc(100% + 8px)" }
                }
            >
                <span
                    className="volumeScrollInteractionWarningTooltipInner"
                    style={{
                        fontSize: `${tooltipFontSize}px`,
                        transformOrigin:
                            placement === "above"
                                ? "center bottom"
                                : "center top",
                    }}
                >
                    {TOOLTIP_TEXT}
                </span>
            </span>
        </div>
    );
};
