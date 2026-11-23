export {
    authResponse,
    completeSignupBody,
    emailBody,
    emailField,
    loginBody,
    nameField,
    passwordField,
    passwordPersonalInfoProblems,
    publicUser,
    registerBody,
    resetPasswordBody,
    TERMS_VERSION,
    updateProfileBody,
} from "./schemas/auth.schema.js";

export type {
    AuthResponse,
    CompleteSignupBody,
    EmailBody,
    LoginBody,
    PublicUserDto,
    RegisterBody,
    ResetPasswordBody,
    UpdateProfileBody,
} from "./schemas/auth.schema.js";

export { errorResponse } from "./schemas/errors.schema.js";

export type { ErrorResponse } from "./schemas/errors.schema.js";

export {
    categoriesResponse,
    category,
    categoryIdParams,
    categoryResponse,
    createCategoryBody,
    DEFAULT_CATEGORY_COLOR,
    updateCategoryBody,
} from "./schemas/categories.schema.js";

export type {
    CategoriesResponse,
    CategoryDto,
    CategoryResponse,
    CreateCategoryBody,
    UpdateCategoryBody,
} from "./schemas/categories.schema.js";

export {
    createTaskBody,
    task,
    taskIdParams,
    taskResponse,
    taskStatus,
    tasksResponse,
    updateTaskBody,
} from "./schemas/tasks.schema.js";

export type {
    CreateTaskBody,
    TaskDto,
    TaskStatus,
    UpdateTaskBody,
} from "./schemas/tasks.schema.js";

export {
    taskReportQuery,
    taskReportResponse,
    taskReportSummary,
} from "./schemas/reports.schema.js";

export type {
    TaskReportQuery,
    TaskReportResponse,
    TaskReportSummary,
} from "./schemas/reports.schema.js";
