import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Page from "../components/common/Page";
import ProtectedRoute from "../components/common/ProtectedRoute";
import { LNavigate } from "../components/common/LLink";
import AdminLayout from "../layouts/AdminLayout";
import AuthLayout from "../layouts/AuthLayout";
import MainLayout from "../layouts/MainLayout";
import LoginPage from "../pages/auth/LoginPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";
import RegisterPage from "../pages/auth/RegisterPage";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminPostsPage from "../pages/admin/AdminPostsPage";
import AdminReportsPage from "../pages/admin/AdminReportsPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminCategoriesPage from "../pages/admin/AdminCategoriesPage";
import AccountPage from "../pages/account/AccountPage";
import FavoritesPage from "../pages/favorites/FavoritesPage";
import NotFoundPage from "../pages/not-found/NotFoundPage";
import CreatePostPage from "../pages/posts/CreatePostPage";
import EditPostPage from "../pages/posts/EditPostPage";
import HomePage from "../pages/posts/HomePage";
import MyPostsPage from "../pages/posts/MyPostsPage";
import PostDetailsPage from "../pages/posts/PostDetailsPage";
import PrivacyPage from "../pages/privacy/PrivacyPage";
import MyReportsPage from "../pages/reports/MyReportsPage";
import AlertsPage from "../pages/alerts/AlertsPage";
import ChatsPage from "../pages/chat/ChatsPage";
import ChatPage from "../pages/chat/ChatPage";
import LocaleLayout from "./LocaleLayout";
import ScrollToTop from "./ScrollToTop";
import i18n from "../i18n";

function RootRedirect() {
  const lang = i18n.resolvedLanguage === "az" ? "az" : "en";
  return <Navigate to={`/${lang}`} replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route path="/:lang" element={<LocaleLayout />}>
          <Route element={<MainLayout />}>
            <Route index element={<Page titleKey="nav.home"><HomePage /></Page>} />
            <Route path="posts/:slug" element={<PostDetailsPage />} />
            <Route path="privacy" element={<Page titleKey="privacyPage.title"><PrivacyPage /></Page>} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="login" element={<Page titleKey="nav.login"><LoginPage /></Page>} />
            <Route path="register" element={<Page titleKey="nav.register"><RegisterPage /></Page>} />
            <Route path="forgot-password" element={<Page titleKey="auth.forgot.title"><ForgotPasswordPage /></Page>} />
            <Route path="reset-password" element={<Page titleKey="auth.reset.title"><ResetPasswordPage /></Page>} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="account" element={<Page titleKey="nav.account"><AccountPage /></Page>} />
              <Route path="favorites" element={<Page titleKey="nav.favorites"><FavoritesPage /></Page>} />
              <Route path="my-posts" element={<Page titleKey="nav.myPosts"><MyPostsPage /></Page>} />
              <Route path="create-post" element={<Page titleKey="nav.createPost"><CreatePostPage /></Page>} />
              <Route path="posts/:slug/edit" element={<Page titleKey="editPostPage.title"><EditPostPage /></Page>} />
              <Route path="my-reports" element={<Page titleKey="nav.myReports"><MyReportsPage /></Page>} />
              <Route path="alerts" element={<Page titleKey="alertsPage.title"><AlertsPage /></Page>} />
              <Route path="chats" element={<Page titleKey="nav.messages"><ChatsPage /></Page>} />
              <Route path="chats/:chatId" element={<Page titleKey="chatPage.title"><ChatPage /></Page>} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
            <Route element={<MainLayout />}>
              <Route element={<AdminLayout />}>
                <Route path="admin/dashboard" element={<Page admin titleKey="nav.adminDashboard"><AdminDashboardPage /></Page>} />
                <Route path="admin/reports" element={<Page admin titleKey="nav.adminReports"><AdminReportsPage /></Page>} />
                <Route path="admin/posts" element={<Page admin titleKey="nav.adminPosts"><AdminPostsPage /></Page>} />
                <Route path="admin/users" element={<Page admin titleKey="nav.adminUsers"><AdminUsersPage /></Page>} />
                <Route path="admin/categories" element={<Page admin titleKey="nav.adminCategories"><AdminCategoriesPage /></Page>} />
              </Route>
            </Route>
          </Route>

          {/* The dashboard was removed; old links and bookmarks still open the site. */}
          <Route path="dashboard" element={<LNavigate to="/" replace />} />

          <Route element={<MainLayout />}>
            <Route path="*" element={<Page titleKey="notFoundPage.title"><NotFoundPage /></Page>} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
