import { useState, type ReactNode } from "react";
import { createTaskBody, type CreateTaskBody, type TaskDto, type TaskStatus } from "shared";

import type { ApiError } from "../../api/client.js";
import { dueDateInputToIso } from "../../lib/dates.js";
import { STATUS_LABELS } from "../../lib/task-labels.js";
import CategorySelect from "../categories/CategorySelect.js";
import Dropdown from "../ui/Dropdown.js";
import {
    changedFields,
    taskFormValues,
    type TaskDraft,
    type TaskFormValues,
} from "./task-form-values.js";
import "./TaskForm.css";

const STATUS_VALUES: TaskStatus[] = ["todo", "in_progress", "done"];

const PRIORITY_OPTIONS = [
    { value: "5", label: "5 (highest)" },
    { value: "4", label: "4" },
    { value: "3", label: "3" },
    { value: "2", label: "2" },
    { value: "1", label: "1 (lowest)" },
];

type TaskFormProps = {
    /** The task being edited; omit to create a new one. */
    initial?: TaskDto;
    /** The category a new task starts in (ignored when editing). */
    defaultCategoryId?: string | undefined;
    submitLabel: string;
    pendingLabel: string;
    isPending: boolean;
    /** Error from the last save attempt, shown under the form. */
    error: ApiError | null;
    onSubmit: (values: CreateTaskBody) => void;
    onCancel?: () => void;
    /** An extra button shown at the far end of the actions row (e.g. Delete). */
    extraAction?: ReactNode;
    /** Unsaved edits from an earlier visit, applied on top of the starting values. */
    draft?: TaskDraft | undefined;
    /** Called on every edit with the fields that now differ from the starting values. */
    onDraftChange?: (draft: TaskDraft) => void;
    /** Mark each field that differs from the saved task (when editing). */
    markUnsaved?: boolean;
};

type FieldProps = {
    label: string;
    unsaved: boolean;
    className: string;
    children: ReactNode;
};

// A labelled form field. An unsaved one gets an amber border and an "Unsaved" tag
// beside its label; the tag is part of the label, so screen readers hear it too.
function Field({ label, unsaved, className, children }: FieldProps) {
    return (
        <label className={`field ${className} ${unsaved ? "field-unsaved" : ""}`}>
            <span className="field-label">
                {label}
                {unsaved && <span className="unsaved-tag">Unsaved</span>}
            </span>
            {children}
        </label>
    );
}

// One form for both creating and editing a task. Inputs hold strings; on submit
// they are converted to the API's types and checked with the same zod schema
// the backend uses, so the user sees mistakes before anything is sent.
function TaskForm({
    initial,
    defaultCategoryId,
    submitLabel,
    pendingLabel,
    isPending,
    error,
    onSubmit,
    onCancel,
    extraAction,
    draft,
    onDraftChange,
    markUnsaved = false,
}: TaskFormProps) {
    // The form is remounted for a different task or a newer version, so these only
    // need computing once.
    const [saved] = useState(() => taskFormValues(initial, defaultCategoryId));
    const [values, setValues] = useState<TaskFormValues>(() => ({ ...saved, ...draft }));
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const { title, notes, categoryId, priority, estMinutes, dueDate, status } = values;
    const changed = changedFields(saved, values);

    function isUnsaved(field: keyof TaskFormValues): boolean {
        return markUnsaved && field in changed;
    }

    function set<Field extends keyof TaskFormValues>(field: Field, value: TaskFormValues[Field]) {
        const next = { ...values, [field]: value };
        setValues(next);
        onDraftChange?.(changedFields(saved, next));
    }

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
            <Field label="Title" className="span-8" unsaved={isUnsaved("title")}>
                <input
                    value={title}
                    onChange={(event) => {
                        set("title", event.target.value);
                    }}
                    maxLength={200}
                    placeholder="e.g. Redo problem set 3"
                    // The form only appears when the user asks for it, so start typing right away.
                    autoFocus
                    required
                />
            </Field>

            <Field label="Category" className="span-4" unsaved={isUnsaved("categoryId")}>
                <CategorySelect
                    emptyLabel="No category"
                    value={categoryId}
                    onChange={(value) => {
                        set("categoryId", value);
                    }}
                />
            </Field>

            <Field label="Priority" className="span-3" unsaved={isUnsaved("priority")}>
                <Dropdown
                    value={priority}
                    onChange={(value) => {
                        set("priority", value);
                    }}
                    options={PRIORITY_OPTIONS}
                />
            </Field>

            <Field label="Due date" className="span-3" unsaved={isUnsaved("dueDate")}>
                <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => {
                        set("dueDate", event.target.value);
                    }}
                />
            </Field>

            <Field label="Estimate (min)" className="span-3" unsaved={isUnsaved("estMinutes")}>
                <input
                    type="number"
                    min={1}
                    max={1440}
                    step={1}
                    value={estMinutes}
                    onChange={(event) => {
                        set("estMinutes", event.target.value);
                    }}
                    placeholder="e.g. 60"
                />
            </Field>

            <Field label="Status" className="span-3" unsaved={isUnsaved("status")}>
                <Dropdown
                    value={status}
                    onChange={(value) => {
                        set("status", STATUS_VALUES.find((item) => item === value) ?? "todo");
                    }}
                    options={STATUS_VALUES.map((value) => ({
                        value,
                        label: STATUS_LABELS[value],
                    }))}
                />
            </Field>

            <Field label="Notes" className="span-12" unsaved={isUnsaved("notes")}>
                <textarea
                    value={notes}
                    onChange={(event) => {
                        set("notes", event.target.value);
                    }}
                    maxLength={2000}
                    rows={2}
                />
            </Field>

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
