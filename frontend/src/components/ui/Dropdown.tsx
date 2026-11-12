import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import Icon from "./Icon.js";

export type DropdownOption = {
    value: string;
    label: string;
    /** A color dot shown before the label (e.g. a category's color). */
    swatch?: string | undefined;
};

type DropdownProps = {
    value: string;
    options: readonly DropdownOption[];
    onChange: (value: string) => void;
    /** Shown on the button when no option matches `value`: the name of an action menu. */
    placeholder?: string | undefined;
    /** Names the button for screen readers when there is no visible label. */
    ariaLabel?: string | undefined;
    disabled?: boolean | undefined;
    /** "field" looks like a form input; "ghost" is flat, for toolbars. */
    variant?: "field" | "ghost" | undefined;
    className?: string | undefined;
};

const MENU_MIN_WIDTH = 168;
const MENU_MAX_HEIGHT = 280;
const GAP = 4;

type MenuPosition = { left: number; width: number; top?: number; bottom?: number };

// The one drop-down used everywhere in the app (filters, forms, the bulk bar), so
// they all look and behave the same: click to open, arrow keys and Enter to pick,
// Escape to close, and the current choice marked with a check.
function Dropdown({
    value,
    options,
    onChange,
    placeholder,
    ariaLabel,
    disabled = false,
    variant = "field",
    className,
}: DropdownProps) {
    const [position, setPosition] = useState<MenuPosition | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const listId = useId();
    const open = position !== null;
    const selected = options.find((option) => option.value === value);

    function close(refocus: boolean) {
        setPosition(null);

        if (refocus) {
            trigger.current?.focus();
        }
    }

    function openMenu() {
        const rect = trigger.current?.getBoundingClientRect();

        if (!rect || disabled) {
            return;
        }

        const width = Math.max(rect.width, MENU_MIN_WIDTH);
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
        const needed = Math.min(MENU_MAX_HEIGHT, options.length * 36 + 10);
        const roomBelow = window.innerHeight - rect.bottom - GAP - 8;

        // Open upwards when the space below is too small (the bulk bar sits at the bottom).
        setPosition(
            roomBelow >= needed || rect.top < needed
                ? { left, width, top: rect.bottom + GAP }
                : { left, width, bottom: window.innerHeight - rect.top + GAP },
        );
    }

    function items(): HTMLElement[] {
        return Array.from(menu.current?.querySelectorAll<HTMLElement>("[role=option]") ?? []);
    }

    // When the menu opens, move into it: onto the current choice, or the first one.
    useEffect(() => {
        if (open) {
            const all = items();
            (all.find((item) => item.getAttribute("aria-selected") === "true") ?? all[0])?.focus();
        }
    }, [open]);

    // Close on a click elsewhere, a scroll outside the menu, or a resize.
    useEffect(() => {
        if (!open) {
            return;
        }

        function onPointerDown(event: MouseEvent) {
            const target = event.target;

            if (
                target instanceof Node &&
                !menu.current?.contains(target) &&
                !trigger.current?.contains(target)
            ) {
                setPosition(null);
            }
        }

        function onScroll(event: Event) {
            if (!(event.target instanceof Node && menu.current?.contains(event.target))) {
                setPosition(null);
            }
        }

        function onResize() {
            setPosition(null);
        }

        window.addEventListener("mousedown", onPointerDown);
        window.addEventListener("scroll", onScroll, true);
        window.addEventListener("resize", onResize);

        return () => {
            window.removeEventListener("mousedown", onPointerDown);
            window.removeEventListener("scroll", onScroll, true);
            window.removeEventListener("resize", onResize);
        };
    }, [open]);

    function onTriggerKeyDown(event: KeyboardEvent) {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openMenu();
        }
    }

    function onMenuKeyDown(event: KeyboardEvent) {
        const all = items();
        const index = all.findIndex((item) => item === document.activeElement);

        if (event.key === "Escape") {
            // Only close the menu, not whatever panel is behind it.
            event.preventDefault();
            event.stopPropagation();
            close(true);
        } else if (event.key === "Tab") {
            close(false);
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            all[Math.min(index + 1, all.length - 1)]?.focus();
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            all[Math.max(index - 1, 0)]?.focus();
        } else if (event.key === "Home") {
            event.preventDefault();
            all[0]?.focus();
        } else if (event.key === "End") {
            event.preventDefault();
            all[all.length - 1]?.focus();
        } else if (event.key.length === 1 && /\S/.test(event.key)) {
            // Type a letter to jump to the next option starting with it.
            const letter = event.key.toLowerCase();
            const ordered = [...all.slice(index + 1), ...all.slice(0, index + 1)];
            ordered
                .find((item) => item.textContent.trim().toLowerCase().startsWith(letter))
                ?.focus();
        }
    }

    return (
        <>
            <button
                ref={trigger}
                type="button"
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-label={ariaLabel}
                disabled={disabled}
                className={["dropdown", `dropdown-${variant}`, className ?? ""].join(" ")}
                onClick={() => {
                    if (open) {
                        close(false);
                    } else {
                        openMenu();
                    }
                }}
                onKeyDown={onTriggerKeyDown}
            >
                {selected?.swatch && (
                    <span className="category-dot" style={{ background: selected.swatch }} />
                )}
                <span
                    className={selected ? "dropdown-value" : "dropdown-value dropdown-placeholder"}
                >
                    {selected?.label ?? placeholder ?? ""}
                </span>
                <Icon name="chevronDown" size={14} />
            </button>
            {position &&
                // On <body>, so a transformed parent (the bulk bar is centered with one)
                // can't shift a fixed-position menu.
                createPortal(
                    <div
                        ref={menu}
                        id={listId}
                        className="dropdown-menu"
                        role="listbox"
                        style={{ ...position, maxHeight: MENU_MAX_HEIGHT }}
                        onKeyDown={onMenuKeyDown}
                    >
                        {options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={option.value === value}
                                className="dropdown-option"
                                onClick={() => {
                                    close(true);
                                    onChange(option.value);
                                }}
                            >
                                {option.swatch && (
                                    <span
                                        className="category-dot"
                                        style={{ background: option.swatch }}
                                    />
                                )}
                                <span className="dropdown-option-label">{option.label}</span>
                                {option.value === value && <Icon name="check" size={14} />}
                            </button>
                        ))}
                    </div>,
                    document.body,
                )}
        </>
    );
}

export default Dropdown;
