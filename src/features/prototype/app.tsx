import { HashRouter, Routes, Route, Navigate, useParams } from "react-router";
import { PrototypeProvider } from "./store";
import { Shell, NotFound } from "./shell";
import HomePage from "./home";
import MethodologyPage from "./methodology";
import { JobsPage, JobPage, CompanyPage } from "./marketplace";
import {
  PersonPicker,
  RequireRole,
  WorkspaceHome,
  ProfilePage,
  SavedPage,
  ApplyPage,
  ApplicationsPage,
  ApplicationDetail,
} from "./workspace";
import { EmployerJobs, CompanyEditor } from "./employer";
import { SettingsPage, PrivacyPage } from "./settings";
import { CasePage } from "./case";
import {
  OfferApplicationDetailRoute,
  OfferApplicationsRoute,
  OfferCompareRoute,
  OfferRoute,
} from "@/features/contribution-card/offer-applications";
import { FacilitatorPage } from "@/features/contribution-card/facilitator";
import { ProjectEditorPage } from "@/features/contribution-card/profile-projects";
import { EvaluationPage } from "@/features/contribution-card/evaluation";
import { ContributionComparePage } from "@/features/contribution-card/contribution-compare";
/** Old test-screen links (/app/przesiew/...) now live under the offer's applications. */
function LegacyScreeningRedirect() {
  const { jobId, "*": rest } = useParams();
  return <Navigate to={`/app/oferty/${jobId}/aplikacje${rest ? `/${rest}` : ""}`} replace />;
}
function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<HomePage />} />
        <Route path="oferty" element={<JobsPage />} />
        <Route path="oferty/:slug" element={<JobPage />} />
        <Route path="firmy/:slug" element={<CompanyPage />} />
        <Route path="metodologia" element={<MethodologyPage />} />
        <Route path="polityka-prywatnosci" element={<PrivacyPage />} />
        <Route path="auth/:mode" element={<PersonPicker />} />
        <Route
          path="aplikuj/:slug"
          element={
            <RequireRole role="candidate">
              <ApplyPage />
            </RequireRole>
          }
        />
        <Route
          path="app"
          element={
            <RequireRole>
              <WorkspaceHome />
            </RequireRole>
          }
        />
        <Route path="app/onboarding" element={<Navigate to="/app/profil" replace />} />
        <Route
          path="app/profil"
          element={
            <RequireRole role="candidate">
              <ProfilePage />
            </RequireRole>
          }
        />
        <Route
          path="app/profil/podglad"
          element={
            <RequireRole role="candidate">
              <ProfilePage preview />
            </RequireRole>
          }
        />
        <Route
          path="app/profil/projekty/:id"
          element={
            <RequireRole role="candidate">
              <ProjectEditorPage />
            </RequireRole>
          }
        />
        <Route
          path="app/zapisane"
          element={
            <RequireRole role="candidate">
              <SavedPage />
            </RequireRole>
          }
        />
        <Route
          path="app/aplikacje"
          element={
            <RequireRole role="candidate">
              <ApplicationsPage />
            </RequireRole>
          }
        />
        <Route
          path="app/aplikacje/:id"
          element={
            <RequireRole role="candidate">
              <ApplicationDetail />
            </RequireRole>
          }
        />
        <Route
          path="app/aplikacje/:id/wyslano"
          element={
            <RequireRole role="candidate">
              <ApplicationDetail />
            </RequireRole>
          }
        />
        <Route
          path="app/oferty"
          element={
            <RequireRole role="employer">
              <EmployerJobs />
            </RequireRole>
          }
        />
        <Route
          path="app/oferty/:id"
          element={
            <RequireRole role="employer">
              <OfferRoute />
            </RequireRole>
          }
        />
        <Route
          path="app/oferty/:jobId/aplikacje"
          element={
            <RequireRole role="employer">
              <OfferApplicationsRoute />
            </RequireRole>
          }
        />
        <Route
          path="app/oferty/:jobId/aplikacje/porownanie"
          element={
            <RequireRole role="employer">
              <OfferCompareRoute />
            </RequireRole>
          }
        />
        <Route
          path="app/oferty/:jobId/aplikacje/:applicationId"
          element={
            <RequireRole role="employer">
              <OfferApplicationDetailRoute />
            </RequireRole>
          }
        />
        <Route path="app/przesiew" element={<Navigate to="/app/oferty" replace />} />
        <Route path="app/przesiew/:jobId/*" element={<LegacyScreeningRedirect />} />
        <Route
          path="app/organizacja"
          element={
            <RequireRole role="employer">
              <CompanyEditor />
            </RequireRole>
          }
        />
        <Route
          path="app/kandydaci"
          element={
            <RequireRole role="employer">
              <ApplicationsPage employer />
            </RequireRole>
          }
        />
        <Route
          path="app/kandydaci/porownanie"
          element={
            <RequireRole role="employer">
              <ContributionComparePage />
            </RequireRole>
          }
        />
        <Route
          path="app/kandydaci/:id"
          element={
            <RequireRole role="employer">
              <ApplicationDetail employer />
            </RequireRole>
          }
        />
        <Route
          path="app/case"
          element={
            <RequireRole role="operator">
              <CasePage />
            </RequireRole>
          }
        />
        <Route
          path="app/case/ocena/:applicationId"
          element={
            <RequireRole role="operator">
              <EvaluationPage />
            </RequireRole>
          }
        />
        <Route
          path="app/case/karta-wkladu"
          element={
            <RequireRole role="operator">
              <FacilitatorPage />
            </RequireRole>
          }
        />
        <Route path="app/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
export function App() {
  return (
    <PrototypeProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </PrototypeProvider>
  );
}
