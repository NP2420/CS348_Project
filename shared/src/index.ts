export {
    authResponse,
    emailField,
    getPasswordIdentityIssues,
    hexColor,
    isValidTimeZone,
    loginBody,
    nameField,
    passwordField,
    publicUser,
    registerBody,
    registerBodyBase,
    themeMode,
    timezoneField,
    userTheme,
} from "./schemas/auth.schema.js";

export type {
    AuthResponse,
    LoginBody,
    PublicUserDto,
    RegisterBody,
    UserTheme,
} from "./schemas/auth.schema.js";

export { resendVerificationBody, verifyEmailBody } from "./schemas/email-verification.schema.js";

export type {
    ResendVerificationBody,
    VerifyEmailBody,
} from "./schemas/email-verification.schema.js";

export {
    changeEmailBody,
    changePasswordBody,
    deleteAccountBody,
    updateProfileBody,
    updateThemeBody,
} from "./schemas/profile.schema.js";

export type {
    ChangeEmailBody,
    ChangePasswordBody,
    DeleteAccountBody,
    UpdateProfileBody,
    UpdateThemeBody,
} from "./schemas/profile.schema.js";

export { forgotPasswordBody, resetPasswordBody } from "./schemas/password-reset.schema.js";

export type { ForgotPasswordBody, ResetPasswordBody } from "./schemas/password-reset.schema.js";

export { errorResponse } from "./schemas/errors.schema.js";

export type { ErrorResponse } from "./schemas/errors.schema.js";
