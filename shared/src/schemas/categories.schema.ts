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

// Default swatch, the same grey as the database default for categories.color.
export const DEFAULT_CATEGORY_COLOR = "#6B7280";

// POST /api/categories. Mirrors the CHECK constraints on the categories table
// (name 1-50 characters after trimming, colour as #RRGGBB).
export const createCategoryBody = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Name is required")
        .max(50, "Name must be 50 characters or fewer"),
    color: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/, "Color must look like #RRGGBB")
        .default(DEFAULT_CATEGORY_COLOR),
});

export type CreateCategoryBody = z.infer<typeof createCategoryBody>;

// 201 response of POST /api/categories.
export const categoryResponse = z.object({ category });

export type CategoryResponse = z.infer<typeof categoryResponse>;

// PUT /api/categories/:id replaces a category's name and color, so it takes the
// same fields (and the same rules) as creating one.
export const updateCategoryBody = createCategoryBody;

export type UpdateCategoryBody = CreateCategoryBody;

export const categoryIdParams = z.object({
    id: z.uuid({ error: "Category id is invalid" }),
});
