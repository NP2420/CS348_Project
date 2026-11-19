import "./UnsavedDot.css";

// Marks a task (or the New task button) whose form has unsaved edits.
function UnsavedDot() {
    return (
        <span className="unsaved-dot" title="Unsaved changes">
            <span className="visually-hidden">(unsaved changes)</span>
        </span>
    );
}

export default UnsavedDot;
