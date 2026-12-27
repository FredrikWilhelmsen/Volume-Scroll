// Shared styling for popup dropdowns (OverlayPage's NamedDropdown and the
// hotkey dropdowns). The selects and menus match the popup's dark theme
// (#131b28 base) instead of the old light "white" paper that flipped the
// popup's identity when opened.
// Kept out of utils.ts because that module is also bundled for the background
// script, which should not pull in popup/MUI concerns.

// A step lighter than the popup base (#131b28), per issue #350
const MENU_BG = "#1e2c3c";

const hexToRgba = (hex: string, alpha: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// accentColor should be the same accent the dropdown border uses:
// "#1976d2" normally, "#FCB900" when the setting is domain-overridden.
export const getDropdownSelectSx = (accentColor: string) => {
    return {
        height: "32px",
        fontSize: "0.9rem",
        color: "white",
        "& .MuiSelect-icon": {
            color: "white",
        },
        "&:before": {
            borderColor: accentColor,
        },
        "&:hover:not(.Mui-disabled):before": {
            borderColor: `${accentColor} !important`,
        },
        "&:after": {
            borderColor: accentColor,
        },
        boxShadow: "none",
    };
};

export const getDropdownMenuProps = (accentColor: string) => {
    return {
        disableScrollLock: true,
        anchorOrigin: {
            vertical: "bottom" as const,
            horizontal: "left" as const,
        },
        transformOrigin: {
            vertical: "top" as const,
            horizontal: "left" as const,
        },
        PaperProps: {
            sx: {
                bgcolor: MENU_BG,
                boxShadow: "0px 4px 12px rgba(0,0,0,0.3)",
                marginTop: "4px",
                "& .MuiMenuItem-root": {
                    fontSize: "0.85rem",
                    padding: "6px 16px",
                    color: "white",
                    "&:hover": {
                        bgcolor: "rgba(255, 255, 255, 0.09) !important",
                    },
                    "&.Mui-selected": {
                        bgcolor: `${hexToRgba(accentColor, 0.18)} !important`,
                        color: accentColor,
                        fontWeight: 500,
                        "&:hover": {
                            bgcolor: `${hexToRgba(accentColor, 0.28)} !important`,
                        },
                    },
                },
            },
        },
    };
};