import { Route, Routes } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import HomePage from "@/pages/HomePage";
import ExplorePage from "@/pages/ExplorePage";
import DonationDetailsPage from "@/pages/DonationDetailsPage";
import DonatePage from "@/pages/DonatePage";
import NotFoundPage from "@/pages/NotFoundPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import DashboardPage from "@/pages/DashboardPage";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute, { GuestOnly } from "@/components/auth/ProtectedRoute";

/**
 * Route map for the whole MVP. AuthProvider wraps everything so any page can ask "who is signed in?".
 * Only /dashboard requires a login for now. Donate and request actions get gated in Phase 2/3,
 * when they start writing real data.
 */
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="donate" element={<DonatePage />} />
          <Route path="donations/:id" element={<DonationDetailsPage />} />
          <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="login" element={<GuestOnly><LoginPage /></GuestOnly>} />
          <Route path="register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
          <Route path="forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
