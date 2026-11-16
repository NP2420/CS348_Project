import { Router } from "express";

import { categoryIdParams, createCategoryBody, updateCategoryBody } from "shared";

import { authenticated, requireAuth } from "../auth/auth.middleware.js";
import { NotFoundError } from "../../lib/errors.js";
import {
    deleteCategoryForUser,
    insertCategory,
    listCategoriesForUser,
    updateCategoryForUser,
} from "./categories.repository.js";

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth);

// List the signed-in user's categories
categoriesRouter.get("/", async (req, res) => {
    const { userId } = authenticated(req);
    const categories = await listCategoriesForUser(userId);

    res.status(200).json({ categories });
});

// Create a category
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
        throw new NotFoundError("Category not found");
    }

    res.status(200).json({ category });
});

// Delete a category. Category's tasks are kept and become uncategorized
categoriesRouter.delete("/:id", async (req, res) => {
    const { userId } = authenticated(req);
    const { id } = categoryIdParams.parse(req.params);

    if (!(await deleteCategoryForUser(userId, id))) {
        throw new NotFoundError("Category not found");
    }

    res.status(204).end();
});
