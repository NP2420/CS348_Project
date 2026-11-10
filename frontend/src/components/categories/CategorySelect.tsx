import type { ComponentProps } from "react";

import { useCategories } from "../../hooks/categories/useCategories.js";

type CategorySelectProps = Omit<ComponentProps<"select">, "children"> & {
    /** Label for the empty option: "No category" on a task form, "All categories" on a filter. */
    emptyLabel: string;
    /** When given, the list ends with "New category..."; picking it calls this instead of onChange. */
    onRequestNew?: () => void;
};

const NEW_CATEGORY_VALUE = "__new__";

// A <select> whose options are the user's categories from GET /api/categories.
// Nothing is hard-coded: add a row to the categories table and it appears here.
// Accepts normal <select> props, so it works with react-hook-form's register().
function CategorySelect({
    emptyLabel,
    disabled,
    onRequestNew,
    onChange,
    ...selectProps
}: CategorySelectProps) {
    const { data, isLoading, isError } = useCategories();

    return (
        <>
            <select
                {...selectProps}
                disabled={disabled === true || isLoading}
                onChange={(event) => {
                    if (onRequestNew && event.target.value === NEW_CATEGORY_VALUE) {
                        // Not a real category: keep the current selection and open the creator.
                        onRequestNew();
                        return;
                    }

                    onChange?.(event);
                }}
            >
                <option value="">{isLoading ? "Loading categories..." : emptyLabel}</option>
                {data?.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                        {category.name}
                    </option>
                ))}
                {onRequestNew && <option value={NEW_CATEGORY_VALUE}>New category…</option>}
            </select>
            {isError && <span role="alert">Could not load categories.</span>}
        </>
    );
}

export default CategorySelect;
