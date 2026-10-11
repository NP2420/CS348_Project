export {
    authResponse,
    emailField,
    getPasswordIdentityIssues,
    isValidTimeZone,
    loginBody,
    nameField,
    passwordField,
    publicUser,
    registerBody,
    registerBodyBase,
    timezoneField,
} from "./schemas/auth.schema.js";

export type { AuthResponse, LoginBody, PublicUserDto, RegisterBody } from "./schemas/auth.schema.js";

export { resendVerificationBody, verifyEmailBody } from "./schemas/email-verification.schema.js";

export type {
    ResendVerificationBody,
    VerifyEmailBody,
} from "./schemas/email-verification.schema.js";

export { changeEmailBody, changePasswordBody, updateProfileBody } from "./schemas/profile.schema.js";

export type {
    ChangeEmailBody,
    ChangePasswordBody,
    UpdateProfileBody,
} from "./schemas/profile.schema.js";

export { errorResponse } from "./schemas/errors.schema.js";

export type { ErrorResponse } from "./schemas/errors.schema.js";
