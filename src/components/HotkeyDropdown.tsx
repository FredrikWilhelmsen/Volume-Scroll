import React, { useState } from "react";
import Tooltip from "@mui/material/Tooltip/Tooltip";
import FormControl from "@mui/material/FormControl";
import Select, { SelectChangeEvent } from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { getDropdownMenuProps, getDropdownSelectSx } from "./dropdownMenuStyles";

interface HotkeyDropdownProps {
    value: string;
    onChange: (newValue: string) => void;
    disabled?: boolean;
    tooltip: string;
    allowedKeys: string[];
    allowMouse45: boolean;
    isOverridden?: boolean;
}

// Hotkeys can only be set to mouse buttons and modifier keys, and which
// of those are allowed varies per hotkey setting.
const buildHotkeyOptions = (
    allowedKeys: string[],
    allowMouse45: boolean,
): { value: string; label: string }[] => {
    const options = [
        { value: "Left Mouse", label: "Left Mouse" },
        { value: "Middle Mouse", label: "Middle Mouse" },
        { value: "Right Mouse", label: "Right Mouse" },
    ];
    if (allowMouse45) {
        options.push(
            { value: "Mouse 4", label: "Mouse 4" },
            { value: "Mouse 5", label: "Mouse 5" },
        );
    }
    allowedKeys.forEach((key) => options.push({ value: key, label: key }));
    return options;
};

const HotkeyDropdown: React.FC<HotkeyDropdownProps> = ({
    value,
    onChange,
    disabled = false,
    tooltip,
    allowedKeys,
    allowMouse45,
    isOverridden = false,
}) => {
    const [tooltipOpen, setTooltipOpen] = useState(false);
    const [selectOpen, setSelectOpen] = useState(false);

    const accentColor = isOverridden ? "#FCB900" : "#1976d2";

    const handleChange = (e: SelectChangeEvent<string>) => {
        onChange(e.target.value);
    };

    const options = buildHotkeyOptions(allowedKeys, allowMouse45);

    return (
        <Tooltip
            title={tooltip}
            open={tooltipOpen && !selectOpen}
            onOpen={() => setTooltipOpen(true)}
            onClose={() => setTooltipOpen(false)}
            disableInteractive
        >
            <div style={{ width: "100%" }}>
                <FormControl
                    variant="standard"
                    size="small"
                    style={{ width: "100%" }}
                >
                    <Select
                        value={value}
                        onChange={handleChange}
                        disabled={disabled}
                        onOpen={() => setSelectOpen(true)}
                        onClose={() => setSelectOpen(false)}
                        sx={getDropdownSelectSx(accentColor)}
                        MenuProps={getDropdownMenuProps(accentColor)}
                    >
                        {options.map((opt) => (
                            <MenuItem key={opt.value} value={opt.value}>
                                {opt.label}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </div>
        </Tooltip>
    );
};

export default HotkeyDropdown;