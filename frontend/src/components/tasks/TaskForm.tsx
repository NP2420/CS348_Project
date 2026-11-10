import { useState, type ReactNode } from "react";
import { createTaskBody, type CreateTaskBody, type TaskDto, type TaskStatus } from "shared";

import type { ApiError } from "../../api/client.js";
import { dueDateInputToIso, isoToDueDateInput } from "../../lib/dates.js";
import { STATUS_LABELS } from "../../lib/task-labels.js";
import CategorySelect from "../categories/CategorySelect.js";
import NewCategoryForm from "../categories/NewCategoryForm.js";

type TaskFormProps = {
    /** The task being edited; omit to create a new one. */
    initial?: TaskDto;
    submitLabel: string;
    pendingLabel: string;
    isPending: boolean;
    /** Error from the last save attempt, shown under the form. */
    error: ApiError | null;
    onSubmit: (values: CreateTaskBody) => void;
    onCancel?: () => void;
    /** An extra button shown at the far end of the actions row (e.g. Delete). */
    extraAction?: ReactNode;
};

// One form for both creating and editing a task. Inputs hold strings; on submit
// they are converted to the API's types and checked with the same zod schema
// the backend uses, so the user sees mistakes before anything is sent.
function TaskForm({
    initial,
    submitLabel,
    pendingLabel,
    isPending,
    error,
    onSubmit,
    onCancel,
    extraAction,
}: TaskFormProps) {
    const [title, setTitle] = useState(initial?.title ?? "");
    const [notes, setNotes] = useState(initial?.notes ?? "");
    const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
    const [creatingCategory, setCreatingCategory] = useState(false);
    const [priority, setPriority] = useState(String(initial?.priority ?? 3));
    const [estMinutes, setEstMinutes] = useState(
        initial?.estMinutes == null ? "" : String(initial.estMinutes),
    );
    const [dueDate, setDueDate] = useState(isoToDueDateInput(initial?.dueAt ?? null));
    const [status, setStatus] = useState<TaskStatus>(initial?.status ?? "todo");
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const serverFieldErrors = error?.fieldErrors ? Object.values(error.fieldErrors).flat() : [];

    return (
        <form
            className="task-form"
            onSubmit={(event) => {
                event.preventDefault();

                const result = createTaskBody.safeParse({
                    title,
                    notes: notes.trim() === "" ? null : notes,
                    categoryId: categoryId === "" ? null : categoryId,
                    priority: Number(priority),
                    estMinutes: estMinutes.trim() === "" ? null : Number(estMinutes),
                    dueAt: dueDateInputToIso(dueDate),
                    status,
                });

                if (!result.success) {
                    setValidationErrors(result.error.issues.map((issue) => issue.message));
                    return;
                }

                setValidationErrors([]);
                onSubmit(result.data);
            }}
        >
            <label className="field span-8">
                Title
                <input
                    value={title}
                    onChange={(event) => {
                        setTitle(event.target.value);
                    }}
                    maxLength={200}
                    placeholder="e.g. Redo problem set 3"
                    // The form only appears when the user asks for it, so start typing right away.
                    autoFocus
                    required
                />
            </label>

            <label className="field span-4">
                Category
                <CategorySelect
                    emptyLabel="No category"
                    value={categoryId}
                    onChange={(event) => {
                        setCategoryId(event.target.value);
                    }}
                    onRequestNew={() => {
                        setCreatingCategory(true);
                    }}
                />
            </label>

            {creatingCategory && (
                <NewCategoryForm
                    onCreated={(created) => {
                        setCategoryId(created.id);
                        setCreatingCategory(false);
                    }}
                    onCancel={() => {
                        setCreatingCategory(false);
                    }}
                />
            )}

            <label className="field span-3">
                Priority
                <select
                    value={priority}
                    onChange={(event) => {
                        setPriority(event.target.value);
                    }}
                >
                    <option value="5">5 (highest)</option>
                    <option value="4">4</option>
                    <option value="3">3</option>
                    <option value="2">2</option>
                    <option value="1">1 (lowest)</option>
                </select>
            </label>

            <label className="field span-3">
                Due date
                <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => {
                        setDueDate(event.target.value);
                    }}
                />
            </label>

            <label className="field span-3">
                Estimate (min)
                <input
                    type="number"
                    min={1}
                    max={1440}
                    step={1}
                    value={estMinutes}
                    onChange={(event) => {
                        setEstMinutes(event.target.value);
                    }}
                    placeholder="e.g. 60"
                />
            </label>

            <label className="field span-3">
                Status
                <select
                    value={status}
                    onChange={(event) => {
                        setStatus(event.target.value as TaskStatus);
                    }}
                >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </label>

            <label className="field span-12">
                Notes
                <textarea
                    value={notes}
                    onChange={(event) => {
                        setNotes(event.target.value);
                    }}
                    maxLength={2000}
                    rows={2}
                />
            </label>

            {validationErrors.length > 0 && (
                <ul className="form-errors span-12" role="alert">
                    {validationErrors.map((message) => (
                        <li key={message}>{message}</li>
                    ))}
                </ul>
            )}

            {error && (
                <div className="form-errors span-12" role="alert">
                    <p>{error.message}</p>
                    {serverFieldErrors.length > 0 && (
                        <ul>
                            {serverFieldErrors.map((message) => (
                                <li key={message}>{message}</li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            <div className="form-actions span-12">
                <button type="submit" className="button-primary" disabled={isPending}>
                    {isPending ? pendingLabel : submitLabel}
                </button>
                {onCancel && (
                    <button type="button" onClick={onCancel} disabled={isPending}>
                        Cancel
                    </button>
                )}
                {extraAction && <div className="form-actions-end">{extraAction}</div>}
            </div>
        </form>
    );
}

export default TaskForm;
