import { categoriesResponse } from "shared";

import { apiFetch } from "./client.js";

export async function fetchCategories() {
    return apiFetch("/categories", categoriesResponse);
}
