import { useCategories } from "../../hooks/categories/useCategories.js";
import Dropdown from "../ui/Dropdown.js";

type CategorySelectProps = {
    /** The chosen category's id, or "" for none. */
    value: string;
    onChange: (categoryId: string) => void;
    /** Label for the empty choice: "No category" on a task form, "All categories" on a filter. */
    emptyLabel: string;
    ariaLabel?: string | undefined;
    disabled?: boolean | undefined;
};

// A drop-down whose choices are the user's categories from GET /api/categories.
// Nothing is hard-coded: add a row to the categories table and it appears here.
function CategorySelect({ value, onChange, emptyLabel, ariaLabel, disabled }: CategorySelectProps) {
    const { data, isLoading, isError } = useCategories();

    return (
        <>
            <Dropdown
                value={value}
                onChange={onChange}
                ariaLabel={ariaLabel}
                disabled={disabled === true || isLoading}
                options={[
                    { value: "", label: isLoading ? "Loading categories..." : emptyLabel },
                    ...(data?.categories.map((category) => ({
                        value: category.id,
                        label: category.name,
                        swatch: category.color,
                    })) ?? []),
                ]}
            />
            {isError && <span role="alert">Could not load categories.</span>}
        </>
    );
}

export default CategorySelect;
