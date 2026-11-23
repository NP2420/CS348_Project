import { Navigate, Route, Routes } from "react-router-dom";

import RequireAuth from "./components/auth/RequireAuth.js";
import RedirectIfAuthenticated from "./components/auth/RedirectIfAuthenticated.js";
import AppLayout from "./components/layout/AppLayout.js";
import CompleteSignupPage from "./pages/CompleteSignupPage.js";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.js";
import PrivacyPage from "./pages/legal/PrivacyPage.js";
import TermsPage from "./pages/legal/TermsPage.js";
import LoginPage from "./pages/LoginPage.js";
import RegisterPage from "./pages/RegisterPage.js";
import ReportPage from "./pages/ReportPage.js";
import ResetPasswordPage from "./pages/ResetPasswordPage.js";
import SettingsPage from "./pages/SettingsPage.js";
import TasksPage from "./pages/TasksPage.js";

function App() {
    return (
        <Routes>
            <Route element={<RedirectIfAuthenticated />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Opened from an email, so reachable whether or not someone is signed in. */}
            <Route path="/complete-signup" element={<CompleteSignupPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />

            <Route element={<RequireAuth />}>
                <Route element={<AppLayout />}>
                    <Route path="/" element={<Navigate to="/tasks" replace />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/report" element={<ReportPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
