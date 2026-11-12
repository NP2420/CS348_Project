import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import {
    COLUMN_LABELS,
    OPTIONAL_COLUMNS,
    type ColumnPrefs,
    type OptionalColumn,
} from "../../lib/column-prefs.js";
import Icon from "../ui/Icon.js";

type ColumnsMenuProps = {
    prefs: ColumnPrefs;
    onToggle: (column: OptionalColumn) => void;
    /** Columns that can't be shown right now (a grouped-by column is already implied). */
    unavailable: OptionalColumn | null;
};

const MENU_WIDTH = 188;

// A toolbar button that lists the optional columns, each one switched on or off.
// The choice is remembered (see useColumnPrefs).
function ColumnsMenu({ prefs, onToggle, unavailable }: ColumnsMenuProps) {
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const listId = useId();
    const open = position !== null;

    function close(refocus: boolean) {
        setPosition(null);

        if (refocus) {
            trigger.current?.focus();
        }
    }

    function openMenu() {
        const rect = trigger.current?.getBoundingClientRect();

        if (rect) {
            setPosition({
                top: rect.bottom + 4,
                left: Math.max(
                    8,
                    Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8),
                ),
            });
        }
    }

    function items(): HTMLElement[] {
        return Array.from(
            menu.current?.querySelectorAll<HTMLElement>("[role=menuitemcheckbox]") ?? [],
        );
    }

    useEffect(() => {
        if (open) {
            items()[0]?.focus();
        }
    }, [open]);

    useEffect(() => {
        if (!open) {
            return;
        }

        function onPointerDown(event: MouseEvent) {
            if (
                event.target instanceof Node &&
                !menu.current?.contains(event.target) &&
                !trigger.current?.contains(event.target)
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

    function onMenuKeyDown(event: KeyboardEvent) {
        const all = items();
        const index = all.findIndex((item) => item === document.activeElement);

        if (event.key === "Escape") {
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
        }
    }

    return (
        <>
            <button
                ref={trigger}
                type="button"
                className="columns-button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                onClick={() => {
                    if (open) {
                        close(false);
                    } else {
                        openMenu();
                    }
                }}
            >
                <Icon name="columns" size={15} />
                Columns
            </button>
            {position &&
                createPortal(
                    <div
                        ref={menu}
                        id={listId}
                        className="dropdown-menu"
                        role="menu"
                        aria-label="Columns"
                        style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
                        onKeyDown={onMenuKeyDown}
                    >
                        {OPTIONAL_COLUMNS.filter((column) => column !== unavailable).map(
                            (column) => (
                                <button
                                    key={column}
                                    type="button"
                                    role="menuitemcheckbox"
                                    aria-checked={prefs[column]}
                                    className="dropdown-option"
                                    onClick={() => {
                                        onToggle(column);
                                    }}
                                >
                                    <span className="dropdown-option-label">
                                        {COLUMN_LABELS[column]}
                                    </span>
                                    {prefs[column] && <Icon name="check" size={14} />}
                                </button>
                            ),
                        )}
                    </div>,
                    document.body,
                )}
        </>
    );
}

export default ColumnsMenu;
