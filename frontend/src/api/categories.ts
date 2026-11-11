import {
    categoriesResponse,
    categoryResponse,
    type CreateCategoryBody,
    type UpdateCategoryBody,
} from "shared";
import { z } from "zod";

import { apiFetch } from "./client.js";

export async function fetchCategories() {
    return apiFetch("/categories", categoriesResponse);
}

export async function createCategory(input: CreateCategoryBody) {
    return apiFetch("/categories", categoryResponse, { method: "POST", body: input });
}

const empty = z.undefined();

export async function updateCategory(id: string, input: UpdateCategoryBody) {
    return apiFetch(`/categories/${encodeURIComponent(id)}`, categoryResponse, {
        method: "PUT",
        body: input,
    });
}

export async function deleteCategory(id: string) {
    return apiFetch(`/categories/${encodeURIComponent(id)}`, empty, { method: "DELETE" });
}
