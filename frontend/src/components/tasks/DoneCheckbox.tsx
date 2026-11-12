import { useEffect, useRef, useState } from "react";
import type { TaskDto, TaskStatus } from "shared";

import { STATUS_LABELS } from "../../lib/task-labels.js";

type DoneCheckboxProps = {
    task: TaskDto;
    /** True while an update to this task is still on its way to the server. */
    disabled: boolean;
    /** Click on the box: complete the task, or reopen it. */
    onToggleDone: (task: TaskDto) => void;
    /** Pick a status from the menu. */
    onChangeStatus: (task: TaskDto, status: TaskStatus) => void;
};

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const MENU_WIDTH = 136;
const MENU_GAP = 4;
// Two items of 34px, 4px padding and a 1px border on each side.
const MENU_HEIGHT = 2 * 34 + 10;

type MenuPosition = { top: number; left: number };

// The status box in front of a task row. Empty is "to do", a diagonal half is
// "in progress" and a check is "done". Clicking the box completes or reopens the
// task; hovering it (or pressing Arrow down on it) opens a menu with the other two statuses. Shared
// by the Tasks and Report tables so both behave the same.
function DoneCheckbox({ task, disabled, onToggleDone, onChangeStatus }: DoneCheckboxProps) {
    const [menu, setMenu] = useState<MenuPosition | null>(null);
    const list = useRef<HTMLDivElement>(null);
    const box = useRef<HTMLButtonElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const open = menu !== null;

    // Never leave a pending open/close behind when the row goes away.
    useEffect(
        () => () => {
            window.clearTimeout(timer.current);
        },
        [],
    );

    // Close on Escape, on a click anywhere else, and when the page scrolls
    // (the menu is positioned on screen, so it would drift away from its row).
    useEffect(() => {
        if (!open) {
            return;
        }

        function close() {
            setMenu(null);
        }

        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.stopPropagation();
                close();
                box.current?.focus();
            }
        }

        window.addEventListener("click", close);
        window.addEventListener("scroll", close, true);
        window.addEventListener("keydown", onKey, true);

        return () => {
            window.removeEventListener("click", close);
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("keydown", onKey, true);
        };
    }, [open]);

    function openMenu() {
        const rect = box.current?.getBoundingClientRect();

        if (!rect) {
            return;
        }

        // Prefer the space to the left of the box; when the window is too narrow
        // for that, open just below it instead.
        const leftOfBox = rect.left - MENU_WIDTH - MENU_GAP;

        if (leftOfBox >= 8) {
            // Centered on the task's row, so the options sit level with it.
            const row = box.current?.closest("tr")?.getBoundingClientRect() ?? rect;
            setMenu({ top: row.top + row.height / 2 - MENU_HEIGHT / 2, left: leftOfBox });
        } else {
            setMenu({ top: rect.bottom + MENU_GAP, left: Math.max(8, rect.left) });
        }
    }

    // Hovering the box opens the menu after a short pause; leaving closes it
    // after a short grace period, so the pointer can travel into the menu.
    function hoverIn() {
        window.clearTimeout(timer.current);

        if (!open && !disabled) {
            timer.current = window.setTimeout(openMenu, 140);
        }
    }

    function hoverOut() {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
            setMenu(null);
        }, 160);
    }

    return (
        <span className="status-control" onMouseEnter={hoverIn} onMouseLeave={hoverOut}>
            <button
                ref={box}
                type="button"
                role="checkbox"
                aria-checked={
                    task.status === "done" ? true : task.status === "in_progress" ? "mixed" : false
                }
                className="done-checkbox"
                data-state={task.status}
                disabled={disabled}
                aria-label={`${task.title}: ${STATUS_LABELS[task.status]}`}
                title={task.status === "done" ? "Reopen" : "Mark done"}
                onKeyDown={(event) => {
                    // Keyboard route to the menu: Arrow down opens it and moves into it.
                    if (event.key === "ArrowDown" && !disabled) {
                        event.preventDefault();
                        window.clearTimeout(timer.current);
                        openMenu();
                        window.setTimeout(() => {
                            list.current?.querySelector<HTMLElement>("button")?.focus();
                        }, 0);
                    }
                }}
                onClick={() => {
                    window.clearTimeout(timer.current);
                    setMenu(null);
                    onToggleDone(task);
                }}
            />
            {menu && (
                <div
                    className="dropdown-menu"
                    ref={list}
                    role="menu"
                    style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
                >
                    {STATUSES.filter((status) => status !== task.status).map((status) => (
                        <button
                            key={status}
                            type="button"
                            role="menuitem"
                            className="dropdown-option"
                            onClick={() => {
                                setMenu(null);
                                onChangeStatus(task, status);
                            }}
                        >
                            <span className="done-checkbox status-menu-box" data-state={status} />
                            {STATUS_LABELS[status]}
                        </button>
                    ))}
                </div>
            )}
        </span>
    );
}

export default DoneCheckbox;
