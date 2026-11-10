import { categoriesResponse, categoryResponse, type CreateCategoryBody } from "shared";

import { apiFetch } from "./client.js";

export async function fetchCategories() {
    return apiFetch("/categories", categoriesResponse);
}

export async function createCategory(input: CreateCategoryBody) {
    return apiFetch("/categories", categoryResponse, { method: "POST", body: input });
}
