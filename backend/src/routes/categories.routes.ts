import { Router } from "express";

import { categoryIdParams, createCategoryBody, updateCategoryBody } from "shared";

import { authenticated, requireAuth } from "../middleware/auth.middleware.js";
import { NotFoundError } from "../lib/errors.js";
import {
    deleteCategoryForUser,
    insertCategory,
    listCategoriesForUser,
    updateCategoryForUser,
} from "../repositories/categories.repository.js";

export const categoriesRouter = Router();

// Every route here needs a signed-in user.
categoriesRouter.use(requireAuth);

// List the signed-in user's categories (used to build drop-downs).
categoriesRouter.get("/", async (req, res) => {
    const { userId } = authenticated(req);
    const categories = await listCategoriesForUser(userId);

    res.status(200).json({ categories });
});

// Create a category (used by "New category..." in the task form).
categoriesRouter.post("/", async (req, res) => {
    const { userId } = authenticated(req);
    const input = createCategoryBody.parse(req.body);
    const category = await insertCategory(userId, input);

    res.status(201).json({ category });
});

// Rename or recolor a category.
categoriesRouter.put("/:id", async (req, res) => {
    const { userId } = authenticated(req);
    const { id } = categoryIdParams.parse(req.params);
    const input = updateCategoryBody.parse(req.body);
    const category = await updateCategoryForUser(userId, id, input);

    if (!category) {
        // Also covers another user's category: we never reveal that it exists.
        throw new NotFoundError("Category not found");
    }

    res.status(200).json({ category });
});

// Delete a category. Its tasks are kept and become uncategorized.
categoriesRouter.delete("/:id", async (req, res) => {
    const { userId } = authenticated(req);
    const { id } = categoryIdParams.parse(req.params);

    if (!(await deleteCategoryForUser(userId, id))) {
        throw new NotFoundError("Category not found");
    }

    res.status(204).end();
});
