import type { DailyProgress as Progress } from "../../lib/daily-progress.js";
import Icon from "../ui/Icon.js";
import "./DailyProgress.css";

type DailyProgressProps = {
    progress: Progress;
};

// "4 of 7 done today" with a thin bar.
function DailyProgress({ progress }: DailyProgressProps) {
    const { done, remaining, total } = progress;

    if (total === 0) {
        return <span className="daily-progress muted">Nothing due today</span>;
    }

    const cleared = remaining === 0;

    return (
        <div className={`daily-progress ${cleared ? "daily-progress-done" : ""}`} role="status">
            {cleared ? (
                <span className="daily-progress-label">
                    <Icon name="check" size={14} />
                    All done for today
                </span>
            ) : (
                <span className="daily-progress-label">
                    <strong>{done}</strong> of {total} done today
                </span>
            )}
            <span className="progress-bar" aria-hidden>
                <span
                    className="progress-fill"
                    style={{ width: `${String((done / total) * 100)}%` }}
                />
            </span>
        </div>
    );
}

export default DailyProgress;
