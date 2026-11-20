import { useEffect, useEffectEvent, useState } from "react";
import { updateCategoryBody, type CategoryDto } from "shared";

import { useCategories } from "../../hooks/categories/useCategories.js";
import {
    useDeleteCategory,
    useUpdateCategory,
} from "../../hooks/categories/useManageCategories.js";
import { useToast } from "../../hooks/ui/useToast.js";
import Icon from "../ui/Icon.js";
import NewCategoryForm from "./NewCategoryForm.js";
import "./CategoriesPanel.css";

type CategoriesPanelProps = {
    onClose: () => void;
    /** The category the task list is currently filtered to, if any. */
    activeCategoryId: string;
    /** Filter the task list to a category ("" clears the filter). */
    onFilter: (categoryId: string) => void;
};

// What one row is doing: just showing, being renamed/recolored, or asking
// before it deletes.
type RowMode = "view" | "edit" | "confirm-delete";

type CategoryRowProps = {
    category: CategoryDto;
    active: boolean;
    onFilter: (categoryId: string) => void;
};

function CategoryRow({ category, active, onFilter }: CategoryRowProps) {
    const [mode, setMode] = useState<RowMode>("view");
    const [name, setName] = useState(category.name);
    const [color, setColor] = useState(category.color);
    const [message, setMessage] = useState<string | null>(null);
    const update = useUpdateCategory();
    const remove = useDeleteCategory();
    const toast = useToast();

    function startEdit() {
        setName(category.name);
        setColor(category.color);
        setMessage(null);
        setMode("edit");
    }

    function backToView() {
        setMessage(null);
        setMode("view");
    }

    function save() {
        const parsed = updateCategoryBody.safeParse({ name, color });

        if (!parsed.success) {
            setMessage(parsed.error.issues[0]?.message ?? "Invalid category");
            return;
        }

        update.mutate(
            { id: category.id, input: parsed.data },
            {
                onSuccess: backToView,
                onError: (error) => {
                    setMessage(error.message);
                },
            },
        );
    }

    function confirmDelete() {
        remove.mutate(category.id, {
            onSuccess: () => {
                toast(`Deleted "${category.name}"`);
            },
            onError: (error) => {
                setMessage(error.message);
                setMode("view");
            },
        });
    }

    if (mode === "edit") {
        return (
            <li className="category-row category-row-editing">
                <input
                    type="text"
                    value={name}
                    maxLength={50}
                    aria-label={`Name of ${category.name}`}
                    autoFocus
                    onChange={(event) => {
                        setName(event.target.value);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") {
                            event.preventDefault();
                            save();
                        } else if (event.key === "Escape") {
                            event.preventDefault();
                            event.stopPropagation();
                            backToView();
                        }
                    }}
                />
                <input
                    type="color"
                    value={color}
                    aria-label={`Color of ${category.name}`}
                    onChange={(event) => {
                        setColor(event.target.value.toUpperCase());
                    }}
                />
                <button
                    type="button"
                    className="button-primary"
                    onClick={save}
                    disabled={update.isPending}
                >
                    {update.isPending ? "Saving..." : "Save"}
                </button>
                <button type="button" onClick={backToView}>
                    Cancel
                </button>
                {message !== null && <span role="alert">{message}</span>}
            </li>
        );
    }

    if (mode === "confirm-delete") {
        return (
            <li className="category-row category-row-confirm">
                <p>
                    Delete <strong>{category.name}</strong>?
                </p>
                <button
                    type="button"
                    className="button-danger"
                    onClick={confirmDelete}
                    disabled={remove.isPending}
                >
                    {remove.isPending ? "Deleting..." : "Delete"}
                </button>
                <button type="button" onClick={backToView} disabled={remove.isPending}>
                    Cancel
                </button>
            </li>
        );
    }

    return (
        <li className={`category-row ${active ? "category-row-active" : ""}`}>
            <button
                type="button"
                className="category-main"
                aria-pressed={active}
                title={active ? "Click to show everything" : "Click to filter by this category"}
                onClick={() => {
                    onFilter(active ? "" : category.id);
                }}
            >
                <span
                    className="category-swatch"
                    style={{ background: category.color }}
                    aria-hidden
                />
                <span className="category-name">{category.name}</span>
            </button>
            <span className="category-actions">
                <button
                    type="button"
                    className="icon-button"
                    aria-label={`Edit ${category.name}`}
                    title="Rename or recolor"
                    onClick={startEdit}
                >
                    <Icon name="pencil" />
                </button>
                <button
                    type="button"
                    className="icon-button icon-button-danger"
                    aria-label={`Delete ${category.name}`}
                    title="Delete"
                    onClick={() => {
                        setMessage(null);
                        setMode("confirm-delete");
                    }}
                >
                    <Icon name="trash" />
                </button>
            </span>
            {message !== null && <span role="alert">{message}</span>}
        </li>
    );
}

// A side panel for the user's categories. It is the only place categories are
// added, renamed, recolored or deleted. Clicking a category filters the task list to it.
function CategoriesPanel({ onClose, activeCategoryId, onFilter }: CategoriesPanelProps) {
    const categories = useCategories();
    const toast = useToast();
    const [adding, setAdding] = useState(false);

    const closeOnEscape = useEffectEvent(onClose);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && !event.defaultPrevented) {
                closeOnEscape();
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    return (
        <aside className="task-panel" aria-labelledby="categories-panel-title">
            <div className="panel-title-row">
                <h2 id="categories-panel-title">Categories</h2>
                <button
                    type="button"
                    className="icon-button"
                    aria-label="Close categories"
                    title="Close (Esc)"
                    onClick={onClose}
                >
                    <Icon name="x" />
                </button>
            </div>

            {categories.isLoading && <p className="muted">Loading categories...</p>}
            {categories.isError && <p role="alert">Could not load categories.</p>}
            {categories.isSuccess && categories.data.categories.length === 0 && !adding && (
                <p className="muted">
                    No categories yet. Add one to group your tasks, then pick it when you create or
                    edit a task.
                </p>
            )}

            <ul className="category-list">
                {categories.data?.categories.map((category) => (
                    <CategoryRow
                        key={category.id}
                        category={category}
                        active={activeCategoryId === category.id}
                        onFilter={onFilter}
                    />
                ))}
            </ul>

            {adding && (
                <NewCategoryForm
                    onCreated={(created) => {
                        setAdding(false);
                        toast(`Added "${created.name}"`);
                    }}
                    onCancel={() => {
                        setAdding(false);
                    }}
                />
            )}

            {!adding && (
                <button
                    type="button"
                    className="category-add"
                    onClick={() => {
                        setAdding(true);
                    }}
                >
                    <Icon name="plus" />
                    New category
                </button>
            )}
        </aside>
    );
}

export default CategoriesPanel;
