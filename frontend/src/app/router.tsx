import { Route, Routes } from "react-router-dom";

import { RootLayout } from "@/app/layouts/RootLayout";
import { AuthLayout } from "@/app/layouts/AuthLayout";
import { DashboardLayout } from "@/app/layouts/DashboardLayout";
import { PublicLayout } from "@/app/layouts/PublicLayout";
import {
  RedirectIfAuthenticated,
  RequireAuth,
} from "@/app/guards/RequireAuth";
import { NotFoundPage } from "@/app/pages/NotFoundPage";

import { LandingPage } from "@/features/landing";
import { LoginPage, RegisterPage, VerifyEmailPage, TelegramAuthPage } from "@/features/auth";
import { DashboardPage } from "@/features/dashboard";
import { UsersListPage, ProfilePage } from "@/features/users";
import { CoursesListPage, CourseDetailPage, CourseLearnPage } from "@/features/courses";
import { EnrollmentsListPage } from "@/features/enrollments";
import { CertificatesListPage, CertificateVerifyPage } from "@/features/certificates";
import { PostsListPage } from "@/features/posts";
import { LanguagesListPage } from "@/features/languages";
import { TiersListPage } from "@/features/tiers";

export function AppRouter() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="certificates/verify/:code" element={<CertificateVerifyPage />} />
        </Route>

        <Route path="tg-auth" element={<TelegramAuthPage />} />

        <Route
          element={
            <RedirectIfAuthenticated>
              <AuthLayout />
            </RedirectIfAuthenticated>
          }
        >
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
        </Route>

        <Route
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route path="dashboard" element={<DashboardPage />} />

          <Route path="courses">
            <Route index element={<CoursesListPage />} />
            <Route path=":id" element={<CourseDetailPage />} />
            <Route path=":id/learn" element={<CourseLearnPage />} />
          </Route>

          <Route path="enrollments" element={<EnrollmentsListPage />} />
          <Route path="certificates" element={<CertificatesListPage />} />
          <Route path="users" element={<UsersListPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="posts" element={<PostsListPage />} />
          <Route path="languages" element={<LanguagesListPage />} />
          <Route path="tiers" element={<TiersListPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
