import { Navigate, Route, Routes } from "react-router-dom";

import RequireAuth from "./components/auth/RequireAuth.js";
import RedirectIfAuthenticated from "./components/auth/RedirectIfAuthenticated.js";
import AppLayout from "./components/layout/AppLayout.js";
import CompleteSignup from "./pages/CompleteSignup.js";
import ForgotPassword from "./pages/ForgotPassword.js";
import Privacy from "./pages/legal/Privacy.js";
import Terms from "./pages/legal/Terms.js";
import Login from "./pages/Login.js";
import Register from "./pages/Register.js";
import ReportPage from "./pages/ReportPage.js";
import ResetPassword from "./pages/ResetPassword.js";
import TasksPage from "./pages/TasksPage.js";

function App() {
    return (
        <Routes>
            <Route element={<RedirectIfAuthenticated />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>

            {/* Opened from an email, so reachable whether or not someone is signed in. */}
            <Route path="/complete-signup" element={<CompleteSignup />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />

            <Route element={<RequireAuth />}>
                <Route element={<AppLayout />}>
                    <Route path="/" element={<Navigate to="/tasks" replace />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/report" element={<ReportPage />} />
                </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
