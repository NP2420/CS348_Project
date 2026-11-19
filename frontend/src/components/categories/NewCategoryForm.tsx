import { useState } from "react";
import { createCategoryBody, DEFAULT_CATEGORY_COLOR, type CategoryDto } from "shared";

import { useCreateCategory } from "../../hooks/categories/useCategories.js";
import "./NewCategoryForm.css";

type NewCategoryFormProps = {
    onCreated: (category: CategoryDto) => void;
    onCancel: () => void;
};

// A small inline creator: a name and a color. It is not a <form> because it
// lives inside the task form and forms cannot be nested; Enter is handled by hand.
function NewCategoryForm({ onCreated, onCancel }: NewCategoryFormProps) {
    const [name, setName] = useState("");
    const [color, setColor] = useState(DEFAULT_CATEGORY_COLOR);
    const [message, setMessage] = useState<string | null>(null);
    const create = useCreateCategory();

    function submit() {
        const parsed = createCategoryBody.safeParse({ name, color });

        if (!parsed.success) {
            setMessage(parsed.error.issues[0]?.message ?? "Invalid category");
            return;
        }

        setMessage(null);
        create.mutate(parsed.data, {
            onSuccess: (data) => {
                onCreated(data.category);
            },
            onError: (error) => {
                setMessage(error.message);
            },
        });
    }

    return (
        <div className="new-category span-12" role="group" aria-label="New category">
            <input
                type="text"
                value={name}
                maxLength={50}
                placeholder="Category name"
                aria-label="Category name"
                autoFocus
                onChange={(event) => {
                    setName(event.target.value);
                }}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        submit();
                    } else if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        onCancel();
                    }
                }}
            />
            <input
                type="color"
                value={color}
                aria-label="Category color"
                onChange={(event) => {
                    setColor(event.target.value.toUpperCase());
                }}
            />
            <button
                type="button"
                className="button-primary"
                onClick={submit}
                disabled={create.isPending}
            >
                {create.isPending ? "Adding..." : "Add"}
            </button>
            <button type="button" onClick={onCancel}>
                Cancel
            </button>
            {message !== null && <span role="alert">{message}</span>}
        </div>
    );
}

export default NewCategoryForm;
