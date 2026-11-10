import { z } from "zod";

// A category as the API returns it. user_id is never sent: every category in a
// response already belongs to the signed-in user.
export const category = z.object({
    id: z.uuid(),
    name: z.string(),
    color: z.string(),
});

export type CategoryDto = z.infer<typeof category>;

// GET /api/categories
export const categoriesResponse = z.object({
    categories: z.array(category),
});

export type CategoriesResponse = z.infer<typeof categoriesResponse>;
