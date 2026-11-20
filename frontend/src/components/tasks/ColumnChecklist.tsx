import {
    COLUMN_LABELS,
    OPTIONAL_COLUMNS,
    type ColumnPrefs,
    type OptionalColumn,
} from "../../lib/column-prefs.js";
import "./ColumnChecklist.css";

type ColumnChecklistProps = {
    prefs: ColumnPrefs;
    onToggle: (column: OptionalColumn) => void;
    /** A column that can't be shown right now (a grouped-by column is already implied). */
    unavailable?: OptionalColumn | null;
};

// One checkbox per optional column. The choice is remembered (see useColumnPrefs).
function ColumnChecklist({ prefs, onToggle, unavailable = null }: ColumnChecklistProps) {
    return (
        <fieldset className="view-field view-columns">
            <legend>Columns</legend>
            {OPTIONAL_COLUMNS.filter((column) => column !== unavailable).map((column) => (
                <label key={column} className="view-check">
                    <input
                        type="checkbox"
                        checked={prefs[column]}
                        onChange={() => {
                            onToggle(column);
                        }}
                    />
                    {COLUMN_LABELS[column]}
                </label>
            ))}
        </fieldset>
    );
}

export default ColumnChecklist;
