import { Router } from "express";

import { createCategoryBody } from "shared";

import { authenticated, requireAuth } from "../middleware/auth.js";
import { insertCategory, listCategoriesForUser } from "../repositories/categories.repository.js";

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
