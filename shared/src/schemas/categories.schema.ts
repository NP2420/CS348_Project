import { z } from "zod";

export const category = z.object({
    id: z.uuid(),
    name: z.string(),
    color: z.string(),
});

export type CategoryDto = z.infer<typeof category>;

// GET /api/categories.
export const categoriesResponse = z.object({
    categories: z.array(category),
});

export type CategoriesResponse = z.infer<typeof categoriesResponse>;

// Must match the database default for categories.color.
export const DEFAULT_CATEGORY_COLOR = "#6B7280";

// POST /api/categories. Matches the CHECKs on the categories table.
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

// PUT /api/categories/:id.
export const updateCategoryBody = createCategoryBody;

export type UpdateCategoryBody = CreateCategoryBody;

export const categoryIdParams = z.object({
    id: z.uuid({ error: "Category id is invalid" }),
});
