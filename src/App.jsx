import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import HomePage from "@/pages/HomePage";
import ExplorePage from "@/pages/ExplorePage";
import DonationDetailsPage from "@/pages/DonationDetailsPage";
import DonatePage from "@/pages/DonatePage";
import ComingSoonPage from "@/pages/ComingSoonPage";
import NotFoundPage from "@/pages/NotFoundPage";

/**
 * Route map for the whole MVP. Home, Explore, Donation details and Donate are built; the rest
 * render a clearly labelled placeholder until we build them, one page at a time.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="donate" element={<DonatePage />} />
        <Route path="donations/:id" element={<DonationDetailsPage />} />
        <Route path="dashboard" element={<ComingSoonPage title="Dashboard" />} />
        <Route path="login" element={<ComingSoonPage title="Log in or register" />} />
        <Route path="register" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
