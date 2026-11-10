import { Router } from "express";

import { authenticated, requireAuth } from "../middleware/auth.js";
import { listCategoriesForUser } from "../repositories/categories.repository.js";

export const categoriesRouter = Router();

// Every route here needs a signed-in user.
categoriesRouter.use(requireAuth);

// List the signed-in user's categories (used to build drop-downs).
categoriesRouter.get("/", async (req, res) => {
    const { userId } = authenticated(req);
    const categories = await listCategoriesForUser(userId);

    res.status(200).json({ categories });
});
