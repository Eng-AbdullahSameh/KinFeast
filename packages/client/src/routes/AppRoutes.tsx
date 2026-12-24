import { lazy } from "react";
import { Route, Routes } from "react-router-dom";

import AppShell from "../components/layout/AppShell";
import GuestRoute from "./GuestRoute";
import RootRoute from "./RootRoute";
import RoleRoute from "./RoleRoute";
import ProtectedRoute from "./ProtectedRoute";
import { useCanonicalUrl } from "../hooks/useCanonicalUrl";

// Admin pages
const AdminAnalyticsPage = lazy(
  () => import("../pages/Admin/AdminAnalyticsPage"),
);
const AdminChefsPage = lazy(
  () => import("../pages/Admin/AdminChefsPage"),
);
const AdminDashboardPage = lazy(
  () => import("../pages/Admin/AdminDashboardPage"),
);
const AdminModerationPage = lazy(
  () => import("../pages/Admin/AdminModerationPage"),
);
const AdminRecipesPage = lazy(
  () => import("../pages/Admin/AdminRecipesPage"),
);
const AdminUsersPage = lazy(
  () => import("../pages/Admin/AdminUsersPage"),
);

// Marketing pages
const FeaturedChefsPage = lazy(() => import("../pages/Marketing/FeaturedChefsPage"));

const BecomeChefPage = lazy(() => import("../pages/Marketing/BecomeChefPage"));
const CreatorProgramPage = lazy(() => import("../pages/Marketing/CreatorProgramPage"));
const PartnerPage = lazy(() => import("../pages/Marketing/PartnerPage"));
const RestaurantsPage = lazy(() => import("../pages/Marketing/RestaurantsPage"));
const BrandsPage = lazy(() => import("../pages/Marketing/BrandsPage"));
const AdvertisingPage = lazy(() => import("../pages/Marketing/AdvertisingPage"));
const BusinessHomePage = lazy(() => import("../pages/Business/BusinessHomePage"));
const BusinessTermsPage = lazy(() => import("../pages/Business/BusinessTermsPage"));

// Careers pages
const CareersPage = lazy(() => import("../pages/Careers/CareersPage"));
const CareerDetailPage = lazy(
  () => import("../pages/Careers/CareerDetailPage"),
);
const HiringPage = lazy(() => import("../pages/Careers/HiringPage"));
const JobFormPage = lazy(() => import("../pages/Careers/JobFormPage"));
const ApplicantsPage = lazy(() => import("../pages/Careers/ApplicantsPage"));
const MyApplicationsPage = lazy(
  () => import("../pages/Careers/MyApplicationsPage"),
);
const AdminEmployersPage = lazy(
  () => import("../pages/Admin/AdminEmployersPage"),
);
const AdminApiKeysPage = lazy(
  () => import("../pages/Admin/AdminApiKeysPage"),
);
const AdminNewsletterPage = lazy(
  () => import("../pages/Admin/AdminNewsletterPage"),
);
const AdminAnnouncementsPage = lazy(
  () => import("../pages/Admin/AdminAnnouncementsPage"),
);
const AdminRecipeReportsPage = lazy(
  () => import("../pages/Admin/AdminRecipeReportsPage"),
);
const AdminClosedAccountsPage = lazy(
  () => import("../pages/Admin/AdminClosedAccountsPage"),
);

// Developer documentation
const DevelopersLayout = lazy(
  () => import("../pages/Developers/DevelopersLayout"),
);
const DevelopersIntroductionPage = lazy(
  () => import("../pages/Developers/IntroductionPage"),
);
const DevelopersAuthenticationPage = lazy(
  () => import("../pages/Developers/AuthenticationPage"),
);
const DevelopersReferencePage = lazy(
  () => import("../pages/Developers/ApiReferencePage"),
);
const DevelopersChangelogPage = lazy(
  () => import("../pages/Developers/ChangelogPage"),
);
const DevelopersRateLimitsPage = lazy(() =>
  import("../pages/Developers/GuidesPages").then((module) => ({
    default: module.RateLimitsPage,
  })),
);
const DevelopersErrorsPage = lazy(() =>
  import("../pages/Developers/GuidesPages").then((module) => ({
    default: module.ErrorsPage,
  })),
);
const DevelopersPaginationPage = lazy(() =>
  import("../pages/Developers/GuidesPages").then((module) => ({
    default: module.PaginationPage,
  })),
);

// Authentication pages
const LoginPage = lazy(() => import("../pages/Auth/LoginPage"));
const ForgotPasswordPage = lazy(() =>
  import("../pages/Auth/PasswordResetPages").then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import("../pages/Auth/PasswordResetPages").then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const VerifyEmailPage = lazy(() =>
  import("../pages/Auth/PasswordResetPages").then((m) => ({
    default: m.VerifyEmailPage,
  })),
);
const RegisterPage = lazy(() => import("../pages/Auth/RegisterPage"));

// Chef pages
const ChefDashboardPage = lazy(
  () => import("../pages/Chef-Dashboard/ChefDashboardPage"),
);
const ChefAnalyticsPage = lazy(
  () => import("../pages/Chef-Dashboard/ChefAnalyticsPage"),
);
const AdminMessagesPage = lazy(
  () => import("../pages/Admin/AdminMessagesPage"),
);
const AdminReportsPage = lazy(
  () => import("../pages/Admin/AdminReportsPage"),
);
const ChefsPage = lazy(() => import("../pages/Chefs/ChefsPage"));
const ChefDetailsPage = lazy(
  () => import("../pages/Chefs/ChefDetailsPage"),
);

// General pages
const AboutPage = lazy(() => import("../pages/AboutPage"));
const ContactPage = lazy(() => import("../pages/ContactPage"));
const CategoriesPage = lazy(
  () => import("../pages/CategoriesPage"),
);
const UserDashboardPage = lazy(
  () => import("../pages/User/UserDashboardPage"),
);
const SettingsPage = lazy(() => import("../pages/Settings/SettingsPage"));
const MyRecipesPage = lazy(
  () => import("../pages/Chef-Dashboard/MyRecipesPage"),
);
const RecipeFormPage = lazy(
  () => import("../pages/Chef-Dashboard/RecipeFormPage"),
);
const NotFoundPage = lazy(
  () => import("../pages/NotFoundPage"),
);
const NotificationsPage = lazy(
  () => import("../pages/Notifications/NotificationsPage"),
);
const CollectionsPage = lazy(
  () => import("../pages/Collections/CollectionsPage"),
);
const PublicCollectionPage = lazy(
  () => import("../pages/Collections/PublicCollectionPage"),
);

// Recipe pages
const RecipesPage = lazy(
  () => import("../pages/Recipes/RecipesPage"),
);
const RecipeDetailsPage = lazy(
  () => import("../pages/Recipes/RecipeDetailsPage"),
);
const TrendingPage = lazy(
  () => import("../pages/Recipes/TrendingPage"),
);
const CookWithWhatYouHavePage = lazy(
  () => import("../pages/Recipes/CookWithWhatYouHavePage"),
);

// Informational pages
const PrivacyPolicyPage = lazy(
  () => import("../pages/PrivacyPolicyPage"),
);
const TermsPage = lazy(
  () => import("../pages/TermsPage"),
);
const CookiesPolicyPage = lazy(
  () => import("../pages/CookiesPolicyPage"),
);
const AccessibilityPage = lazy(
  () => import("../pages/AccessibilityPage"),
);
const CommunityGuidelinesPage = lazy(
  () => import("../pages/CommunityGuidelinesPage"),
);
const UnderDevelopmentPage = lazy(
  () => import("../pages/UnderDevelopmentPage"),
);
const PressPage = lazy(
  () => import("../pages/PressPage"),
);
const HowItWorksPage = lazy(
  () => import("../pages/HowItWorksPage"),
);
const HelpCenterPage = lazy(
  () => import("../pages/HelpCenterPage"),
);
const ApiLicensingPage = lazy(
  () => import("../pages/ApiLicensingPage"),
);

// function RouteLoadingFallback() {
//   return (
//     <div
//       className="flex min-h-[60vh] items-center justify-center"
//       role="status"
//       aria-label="Loading page"
//     >
//       <div
//         className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-orange-500 dark:border-stone-700 dark:border-t-orange-400"
//         aria-hidden="true"
//       />
//     </div>
//   );
// }

function AppRoutes() {
  useCanonicalUrl();
  return (
    <AppShell>
        <Routes>
          <Route path="/" element={<RootRoute />} />

          <Route path="/recipes" element={<RecipesPage />} />

          <Route
            path="/recipes/new"
            element={
              <RoleRoute allowedRole="chef">
                <RecipeFormPage />
              </RoleRoute>
            }
          />

          <Route
            path="/recipes/:id/edit"
            element={
              <RoleRoute allowedRole="chef">
                <RecipeFormPage />
              </RoleRoute>
            }
          />

          <Route
            path="/recipes/:slug"
            element={<RecipeDetailsPage />}
          />

          <Route
            path="/cook-with-what-you-have"
            element={<CookWithWhatYouHavePage />}
          />

          <Route path="/chefs" element={<ChefsPage />} />

          <Route
            path="/chefs/:username"
            element={<ChefDetailsPage />}
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <UserDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/chef"
            element={
              <RoleRoute allowedRole="chef">
                <ChefDashboardPage />
              </RoleRoute>
            }
          />

          <Route
            path="/chef/recipes"
            element={
              <RoleRoute allowedRole="chef">
                <MyRecipesPage />
              </RoleRoute>
            }
          />

          <Route
            path="/chef/analytics"
            element={
              <RoleRoute allowedRole="chef">
                <ChefAnalyticsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/collections"
            element={
              <ProtectedRoute>
                <CollectionsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/collections/:id" element={<PublicCollectionPage />} />

          <Route path="/about" element={<AboutPage />} />

          <Route path="/contact" element={<ContactPage />} />

          <Route
            path="/admin"
            element={
              <RoleRoute allowedRole="admin">
                <AdminDashboardPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/users"
            element={
              <RoleRoute allowedRole="admin">
                <AdminUsersPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/chefs"
            element={
              <RoleRoute allowedRole="admin">
                <AdminChefsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/recipes"
            element={
              <RoleRoute allowedRole="admin">
                <AdminRecipesPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/reports"
            element={
              <RoleRoute allowedRole="admin">
                <AdminReportsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/messages"
            element={
              <RoleRoute allowedRole="admin">
                <AdminMessagesPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/moderation"
            element={
              <RoleRoute allowedRole="admin">
                <AdminModerationPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <RoleRoute allowedRole="admin">
                <AdminAnalyticsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />

          <Route
            path="/register"
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />

          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route path="/verify-email" element={<VerifyEmailPage />} />

          <Route path="/trending" element={<TrendingPage />} />

          <Route
            path="/categories"
            element={<CategoriesPage />}
          />

          <Route
            path="/featured-chefs"
            element={<FeaturedChefsPage />}
          />

          <Route
            path="/become-a-chef"
            element={<BecomeChefPage />}
          />

          <Route path="/creator-program" element={<CreatorProgramPage />} />

          <Route path="/partner-with-us" element={<PartnerPage />} />

          <Route
            path="/careers"
            element={<CareersPage />}
          />
          <Route path="/careers/:slug" element={<CareerDetailPage />} />
          <Route
            path="/hiring"
            element={
              <ProtectedRoute>
                <HiringPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hiring/jobs/new"
            element={
              <ProtectedRoute>
                <JobFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hiring/jobs/:id/edit"
            element={
              <ProtectedRoute>
                <JobFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hiring/jobs/:id/applicants"
            element={
              <ProtectedRoute>
                <ApplicantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-applications"
            element={
              <ProtectedRoute>
                <MyApplicationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/employers"
            element={
              <RoleRoute allowedRole="admin">
                <AdminEmployersPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/api-keys"
            element={
              <RoleRoute allowedRole="admin">
                <AdminApiKeysPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/newsletter"
            element={
              <RoleRoute allowedRole="admin">
                <AdminNewsletterPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/recipe-reports"
            element={
              <RoleRoute allowedRole="admin">
                <AdminRecipeReportsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/closed-accounts"
            element={
              <RoleRoute allowedRole="admin">
                <AdminClosedAccountsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/admin/announcements"
            element={
              <RoleRoute allowedRole="admin">
                <AdminAnnouncementsPage />
              </RoleRoute>
            }
          />

          <Route
            path="/how-it-works"
            element={<HowItWorksPage />}
          />

          <Route path="/press" element={<PressPage />} />

          <Route path="/business" element={<BusinessHomePage />} />

          <Route path="/business/terms" element={<BusinessTermsPage />} />

          <Route path="/business/restaurants" element={<RestaurantsPage />} />

          <Route path="/business/brands" element={<BrandsPage />} />

          <Route path="/business/advertising" element={<AdvertisingPage />} />

          <Route
            path="/business/api"
            element={<ApiLicensingPage />}
          />

          <Route path="/developers" element={<DevelopersLayout />}>
            <Route index element={<DevelopersIntroductionPage />} />

            <Route
              path="/developers/authentication"
              element={<DevelopersAuthenticationPage />}
            />

            <Route
              path="/developers/api-reference"
              element={<DevelopersReferencePage />}
            />

            <Route
              path="/developers/guides/rate-limits"
              element={<DevelopersRateLimitsPage />}
            />

            <Route
              path="/developers/guides/errors"
              element={<DevelopersErrorsPage />}
            />

            <Route
              path="/developers/guides/pagination"
              element={<DevelopersPaginationPage />}
            />

            <Route
              path="/developers/changelog"
              element={<DevelopersChangelogPage />}
            />
          </Route>

          <Route path="/help" element={<HelpCenterPage />} />

          <Route
            path="/privacy"
            element={<PrivacyPolicyPage />}
          />

          <Route path="/terms" element={<TermsPage />} />

          <Route
            path="/cookies"
            element={<CookiesPolicyPage />}
          />

          <Route
            path="/accessibility"
            element={<AccessibilityPage />}
          />

          <Route
            path="/community-guidelines"
            element={<CommunityGuidelinesPage />}
          />

          {/* Reachable on purpose, but not linked from the footer or the nav
              yet; it is the page the site shows for sections still being built. */}
          <Route
            path="/under-development"
            element={<UnderDevelopmentPage />}
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
    </AppShell>
  );
}

export default AppRoutes;
