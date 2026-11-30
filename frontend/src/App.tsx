import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { SkyvantaLogo } from '@/components/brand/SkyvantaLogo';

const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ForecastPage = lazy(() => import('@/pages/ForecastPage'));
const MapsPage = lazy(() => import('@/pages/MapsPage'));
const AirQualityPage = lazy(() => import('@/pages/AirQualityPage'));
const AlertsPage = lazy(() => import('@/pages/AlertsPage'));
const ComparisonPage = lazy(() => import('@/pages/ComparisonPage'));
const HistoricalPage = lazy(() => import('@/pages/HistoricalPage'));
const TravelPage = lazy(() => import('@/pages/TravelPage'));
const SriLankaPage = lazy(() => import('@/pages/SriLankaPage'));
const AIPage = lazy(() => import('@/pages/AIPage'));
const SavedLocationsPage = lazy(() => import('@/pages/SavedLocationsPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const LoginPage = lazy(() => import('@/pages/AuthPages').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/AuthPages').then((module) => ({ default: module.RegisterPage })));

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5" role="status" aria-label="Loading SKYVANTA page">
      <SkyvantaLogo />
      <div className="h-1 w-44 overflow-hidden rounded-full bg-muted"><div className="h-full w-1/2 animate-drift rounded-full bg-gradient-to-r from-cyan-400 to-violet-500" /></div>
      <p className="text-xs text-muted-foreground">Loading SKYVANTA Weather Intelligence…</p>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/maps" element={<MapsPage />} />
          <Route path="/air-quality" element={<AirQualityPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/comparison" element={<ComparisonPage />} />
          <Route path="/historical" element={<HistoricalPage />} />
          <Route path="/travel" element={<TravelPage />} />
          <Route path="/sri-lanka" element={<SriLankaPage />} />
          <Route path="/ai" element={<AIPage />} />
          <Route path="/locations" element={<SavedLocationsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
