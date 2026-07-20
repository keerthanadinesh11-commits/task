import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import PrivateRoute       from "./components/PrivateRoute";
import LoginPage          from "./pages/LoginPage";
import RegisterChoicePage from "./pages/RegisterChoicePage";
import RegisterPage       from "./pages/RegisterPage";
import DashboardPage      from "./pages/DashboardPage";
import TasksPage          from "./pages/TasksPage";
import UsersPage          from "./pages/UsersPage";
import ManagersPage       from "./pages/ManagersPage";
import NotificationsPage  from "./pages/NotificationsPage";
import NotFoundPage       from "./pages/NotFoundPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import VerifyOtpPage      from "./pages/VerifyOtpPage";
import ResetPasswordPage  from "./pages/ResetPasswordPage";
import ProfilePage        from "./pages/ProfilePage";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/"                element={<Navigate to="/login" replace />} />
            <Route path="/login"           element={<LoginPage />} />
            <Route path="/register"        element={<RegisterChoicePage />} />
            <Route path="/register/manager" element={<RegisterPage variant="manager" />} />
            <Route path="/register/user"   element={<RegisterPage variant="user" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-otp"      element={<VerifyOtpPage />} />
            <Route path="/reset-password"  element={<ResetPasswordPage />} />
            <Route path="/dashboard"       element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
            <Route path="/tasks"           element={<PrivateRoute><TasksPage /></PrivateRoute>} />
            <Route path="/users"           element={<PrivateRoute><UsersPage /></PrivateRoute>} />
            <Route path="/managers"        element={<PrivateRoute><ManagersPage /></PrivateRoute>} />
            <Route path="/notifications"   element={<PrivateRoute><NotificationsPage /></PrivateRoute>} />
            <Route path="/profile"         element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
            <Route path="*"               element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
