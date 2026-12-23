import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Page from "../components/common/Page";
import ProtectedRoute from "../components/common/ProtectedRoute";
import AuthLayout from "../layouts/AuthLayout";
import MainLayout from "../layouts/MainLayout";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminPostsPage from "../pages/admin/AdminPostsPage";
import AdminReportsPage from "../pages/admin/AdminReportsPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminCategoriesPage from "../pages/admin/AdminCategoriesPage";
import AccountPage from "../pages/account/AccountPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import FavoritesPage from "../pages/favorites/FavoritesPage";
import CreatePostPage from "../pages/posts/CreatePostPage";
import EditPostPage from "../pages/posts/EditPostPage";
import HomePage from "../pages/posts/HomePage";
import MyPostsPage from "../pages/posts/MyPostsPage";
import PostDetailsPage from "../pages/posts/PostDetailsPage";
import MyReportsPage from "../pages/reports/MyReportsPage";
import ChatsPage from "../pages/chat/ChatsPage";
import ChatPage from "../pages/chat/ChatPage";
import LocaleLayout from "./LocaleLayout";
import i18n from "../i18n";

function RootRedirect() {
  const lang = i18n.resolvedLanguage === "az" ? "az" : "en";
  return <Navigate to={`/${lang}`} replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route path="/:lang" element={<LocaleLayout />}>
          <Route element={<MainLayout />}>
            <Route index element={<Page titleKey="nav.home"><HomePage /></Page>} />
            <Route path="posts/:slug" element={<PostDetailsPage />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="login" element={<Page titleKey="nav.login"><LoginPage /></Page>} />
            <Route path="register" element={<Page titleKey="nav.register"><RegisterPage /></Page>} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="dashboard" element={<Page titleKey="nav.dashboard"><DashboardPage /></Page>} />
              <Route path="account" element={<Page titleKey="nav.account"><AccountPage /></Page>} />
              <Route path="favorites" element={<Page titleKey="nav.favorites"><FavoritesPage /></Page>} />
              <Route path="my-posts" element={<Page titleKey="nav.myPosts"><MyPostsPage /></Page>} />
              <Route path="create-post" element={<Page titleKey="nav.createPost"><CreatePostPage /></Page>} />
              <Route path="posts/:slug/edit" element={<Page titleKey="editPostPage.title"><EditPostPage /></Page>} />
              <Route path="my-reports" element={<Page titleKey="nav.myReports"><MyReportsPage /></Page>} />
              <Route path="chats" element={<Page titleKey="chatsPage.title"><ChatsPage /></Page>} />
              <Route path="chats/:chatId" element={<Page titleKey="chatPage.title"><ChatPage /></Page>} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
            <Route element={<MainLayout />}>
              <Route path="admin/dashboard" element={<Page titleKey="nav.adminDashboard"><AdminDashboardPage /></Page>} />
              <Route path="admin/reports" element={<Page titleKey="nav.adminReports"><AdminReportsPage /></Page>} />
              <Route path="admin/posts" element={<Page titleKey="nav.adminPosts"><AdminPostsPage /></Page>} />
              <Route path="admin/users" element={<Page titleKey="nav.adminUsers"><AdminUsersPage /></Page>} />
              <Route path="admin/categories" element={<Page titleKey="nav.adminCategories"><AdminCategoriesPage /></Page>} />
            </Route>
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
