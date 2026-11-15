import { Router } from "express";
import { createTaskBody, taskIdParams, updateTaskBody } from "shared";

import { authenticated, requireAuth } from "../middleware/auth.middleware.js";
import { createTask, deleteTask, listTasks, updateTask } from "../services/tasks/tasks.service.js";

export const tasksRouter = Router();

// Every route here needs a signed-in user; every query is scoped to that user.
tasksRouter.use(requireAuth);

// List the signed-in user's tasks.
tasksRouter.get("/", async (req, res) => {
    const { userId } = authenticated(req);
    const tasks = await listTasks(userId);

    res.status(200).json({ tasks });
});

// Create a task.
tasksRouter.post("/", async (req, res) => {
    const { userId } = authenticated(req);
    const input = createTaskBody.parse(req.body);
    const task = await createTask(userId, input);

    res.status(201).json({ task });
});

// Replace a task's editable fields (requires the version the client last saw).
tasksRouter.put("/:id", async (req, res) => {
    const { userId } = authenticated(req);
    const { id } = taskIdParams.parse(req.params);
    const input = updateTaskBody.parse(req.body);
    const task = await updateTask(userId, id, input);

    res.status(200).json({ task });
});

// Delete a task.
tasksRouter.delete("/:id", async (req, res) => {
    const { userId } = authenticated(req);
    const { id } = taskIdParams.parse(req.params);
    await deleteTask(userId, id);

    res.status(204).end();
});
