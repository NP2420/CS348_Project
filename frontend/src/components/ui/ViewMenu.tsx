import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import Icon from "./Icon.js";
import "./ViewMenu.css";

type ViewMenuProps = {
    /** The controls inside the panel (each one labeled by the caller). */
    children: ReactNode;
    /** How many of the panel's settings are away from their defaults; shown on the button. */
    activeCount?: number;
};

const PANEL_WIDTH = 280;

// A "View" button that opens a small panel of display settings, so the toolbar can
// stay for the things you change all the time (search and the status filter).
function ViewMenu({ children, activeCount = 0 }: ViewMenuProps) {
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const open = position !== null;

    function close(refocus: boolean) {
        setPosition(null);

        if (refocus) {
            trigger.current?.focus();
        }
    }

    function openPanel() {
        const rect = trigger.current?.getBoundingClientRect();

        if (rect) {
            setPosition({
                top: rect.bottom + 6,
                left: Math.max(
                    8,
                    Math.min(rect.right - PANEL_WIDTH, window.innerWidth - PANEL_WIDTH - 8),
                ),
            });
        }
    }

    useEffect(() => {
        if (open) {
            panel.current?.querySelector<HTMLElement>("button, input, [tabindex]")?.focus();
        }
    }, [open]);

    useEffect(() => {
        if (!open) {
            return;
        }

        // A drop-down opened from inside the panel lives in its own layer on the page,
        // so clicks and scrolls there still count as being inside.
        function inside(target: EventTarget | null): boolean {
            return (
                target instanceof Element &&
                (panel.current?.contains(target) === true ||
                    trigger.current?.contains(target) === true ||
                    target.closest(".dropdown-menu") !== null)
            );
        }

        function onPointerDown(event: MouseEvent) {
            if (!inside(event.target)) {
                setPosition(null);
            }
        }

        function onScroll(event: Event) {
            if (!inside(event.target)) {
                setPosition(null);
            }
        }

        function onResize() {
            setPosition(null);
        }

        function onKeyDown(event: KeyboardEvent) {
            // The drop-down handles its own Escape first; this one closes the panel.
            if (event.key === "Escape" && !event.defaultPrevented) {
                if (document.querySelector(".dropdown-menu") === null) {
                    event.stopPropagation();
                    close(true);
                }
            }
        }

        window.addEventListener("mousedown", onPointerDown);
        window.addEventListener("scroll", onScroll, true);
        window.addEventListener("resize", onResize);
        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("mousedown", onPointerDown);
            window.removeEventListener("scroll", onScroll, true);
            window.removeEventListener("resize", onResize);
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <>
            <button
                ref={trigger}
                type="button"
                className="view-button"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                onClick={() => {
                    if (open) {
                        close(false);
                    } else {
                        openPanel();
                    }
                }}
            >
                <Icon name="filter" size={15} />
                View
                {activeCount > 0 && (
                    <span className="count-badge">
                        {activeCount}
                        <span className="visually-hidden"> changed</span>
                    </span>
                )}
            </button>
            {position &&
                createPortal(
                    <div
                        ref={panel}
                        id={panelId}
                        className="view-panel"
                        role="dialog"
                        aria-label="View options"
                        style={{ top: position.top, left: position.left, width: PANEL_WIDTH }}
                    >
                        {children}
                    </div>,
                    document.body,
                )}
        </>
    );
}

export default ViewMenu;
