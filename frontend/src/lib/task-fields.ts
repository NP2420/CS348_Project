import type { CreateTaskBody, TaskDto } from "shared";

// The editable fields of a saved task: what an update sends back, and what
// Undo uses to re-create a deleted task.
export function editableFields(task: TaskDto): CreateTaskBody {
    return {
        title: task.title,
        notes: task.notes,
        categoryId: task.categoryId,
        priority: task.priority,
        estMinutes: task.estMinutes,
        dueAt: task.dueAt,
        status: task.status,
    };
}
