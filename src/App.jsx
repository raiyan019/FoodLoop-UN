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
import EditDonationPage from "@/pages/EditDonationPage";
import { AuthProvider } from "@/context/AuthContext";
import { NotificationsProvider } from "@/context/NotificationsContext";
import ProtectedRoute, { GuestOnly } from "@/components/auth/ProtectedRoute";

/**
 * Route map for the whole MVP. AuthProvider wraps everything so any page can ask "who is signed in?".
 * /dashboard and editing a donation require a login (editing: donor accounts only). Publishing on /donate
 * checks the account itself, so visitors can fill in the form before logging in.
 */
export default function App() {
  return (
    <AuthProvider>
      <NotificationsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="donate" element={<DonatePage />} />
            <Route path="donations/:id" element={<DonationDetailsPage />} />
            <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="dashboard/donations/:id/edit" element={<ProtectedRoute allowedRoles={["donor"]}><EditDonationPage /></ProtectedRoute>} />
            <Route path="login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
            <Route path="forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </NotificationsProvider>
    </AuthProvider>
  );
}
