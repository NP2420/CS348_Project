import { Navigate, Route, Routes } from "react-router-dom";

import RequireAuth from "./components/auth/RequireAuth.js";
import RedirectIfAuthenticated from "./components/auth/RedirectIfAuthenticated.js";
import { AuthenticatedLayout } from "./components/layout/AuthenticatedLayout.js";
import { ApplyTheme } from "./components/theme/ApplyTheme.js";
import ForgotPassword from "./pages/ForgotPassword.js";
import Home from "./pages/Home.js";
import Login from "./pages/Login.js";
import Profile from "./pages/Profile.js";
import Register from "./pages/Register.js";
import ResetPassword from "./pages/ResetPassword.js";
import VerifyEmail from "./pages/VerifyEmail.js";

function App() {
    return (
        <>
            <ApplyTheme />

            <Routes>
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                <Route element={<RedirectIfAuthenticated />}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                </Route>

                <Route element={<RequireAuth />}>
                    <Route element={<AuthenticatedLayout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/profile" element={<Profile />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
}

export default App;
