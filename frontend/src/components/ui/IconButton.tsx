import type { ComponentProps } from "react";

import Icon, { type IconName } from "./Icon.js";

type IconButtonProps = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
    icon: IconName;
    /** Spoken by screen readers and shown as a tooltip, since there's no visible text. */
    label: string;
    tone?: "default" | "danger" | "success";
};

// A square button showing only an icon, with an accessible name and tooltip.
function IconButton({ icon, label, tone = "default", className, ...props }: IconButtonProps) {
    return (
        <button
            type="button"
            {...props}
            aria-label={label}
            title={label}
            className={["icon-button", `icon-button-${tone}`, className].filter(Boolean).join(" ")}
        >
            <Icon name={icon} />
        </button>
    );
}

export default IconButton;
