import type { TaskDto } from "shared";

type DoneCheckboxProps = {
    task: TaskDto;
    /** True while an update to this task is still on its way to the server. */
    disabled: boolean;
    onToggle: (task: TaskDto) => void;
};

// The checkbox in front of a task row: tick it to complete the task, untick to
// reopen it. Shared by the Tasks and Report tables so both behave the same.
function DoneCheckbox({ task, disabled, onToggle }: DoneCheckboxProps) {
    const done = task.status === "done";

    return (
        <input
            type="checkbox"
            className="done-checkbox"
            checked={done}
            disabled={disabled}
            aria-label={done ? `Reopen "${task.title}"` : `Mark "${task.title}" done`}
            title={done ? "Reopen" : "Mark done"}
            onChange={() => {
                onToggle(task);
            }}
        />
    );
}

export default DoneCheckbox;
