import { useEffect, useRef } from "react";
import "./ShortcutsDialog.css";

type ShortcutsDialogProps = {
    onClose: () => void;
};

const SHORTCUTS: { keys: string[]; what: string }[] = [
    { keys: ["N"], what: "New task" },
    { keys: ["/"], what: "Search" },
    { keys: ["J", "K"], what: "Move down and up the list" },
    { keys: ["Enter"], what: "Open the highlighted task" },
    { keys: ["Space"], what: "Mark it done, or reopen it" },
    { keys: ["X"], what: "Select it" },
    { keys: ["Ctrl", "click"], what: "Add a row to the selection" },
    { keys: ["Shift", "click"], what: "Select a range of rows" },
    { keys: ["Ctrl", "A"], what: "Select every task" },
    { keys: ["Delete"], what: "Delete the selected tasks" },
    { keys: ["Esc"], what: "Clear the selection, or close" },
    { keys: ["?"], what: "Show this list" },
];

// The cheat sheet opened with "?". A native <dialog>, so Esc closes it and the
// rest of the page is out of reach while it is open.
function ShortcutsDialog({ onClose }: ShortcutsDialogProps) {
    const dialog = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const element = dialog.current;

        if (element && !element.open) {
            element.showModal();
        }
    }, []);

    return (
        <dialog
            ref={dialog}
            className="shortcuts-dialog"
            aria-labelledby="shortcuts-title"
            onClose={onClose}
            onClick={(event) => {
                // A click on the backdrop lands on the dialog element itself.
                if (event.target === dialog.current) {
                    dialog.current.close();
                }
            }}
        >
            <h2 id="shortcuts-title">Keyboard shortcuts</h2>
            <dl className="shortcuts-list">
                {SHORTCUTS.map((shortcut) => (
                    <div key={shortcut.what} className="shortcuts-row">
                        <dt>
                            {shortcut.keys.map((key) => (
                                <kbd key={key}>{key}</kbd>
                            ))}
                        </dt>
                        <dd>{shortcut.what}</dd>
                    </div>
                ))}
            </dl>
        </dialog>
    );
}

export default ShortcutsDialog;
