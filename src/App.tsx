import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useSettings } from './hooks/data';
import { TripPage } from './pages/TripPage';
import { TripsPage } from './pages/TripsPage';
import { BottomNav } from './ui/BottomNav';
import { UpdatePrompt } from './ui/UpdatePrompt';
import { applyTheme } from './ui/theme';

// Seltener genutzte Seiten erst bei Bedarf laden (werden für offline trotzdem vorab gecacht)
const NewTripPage = lazy(() => import('./pages/NewTripPage').then((m) => ({ default: m.NewTripPage })));
const ReviewPage = lazy(() => import('./pages/ReviewPage').then((m) => ({ default: m.ReviewPage })));
const ArchivePage = lazy(() => import('./pages/ArchivePage').then((m) => ({ default: m.ArchivePage })));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })));
const TemplatePage = lazy(() => import('./pages/TemplatePage').then((m) => ({ default: m.TemplatePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const NAV_PATHS = ['/', '/templates', '/archive', '/settings'];

export default function App() {
  const settings = useSettings();
  const { pathname } = useLocation();

  useEffect(() => applyTheme(settings.theme), [settings.theme]);

  useEffect(() => {
    // Daten möglichst vor automatischem Löschen schützen (v. a. Safari).
    navigator.storage?.persist?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Startseite und Reise sind sofort da; die übrigen Seiten im Hintergrund vorladen
  useEffect(() => {
    const t = window.setTimeout(() => {
      import('./pages/NewTripPage');
      import('./pages/TemplatesPage');
      import('./pages/SettingsPage');
    }, 1500);
    return () => window.clearTimeout(t);
  }, []);

  const showNav = NAV_PATHS.includes(pathname);

  return (
    <div className="mx-auto min-h-dvh max-w-xl">
      <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<TripsPage />} />
        <Route path="/new" element={<NewTripPage />} />
        <Route path="/trip/:id" element={<TripPage />} />
        <Route path="/trip/:id/review" element={<ReviewPage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/templates/:id" element={<TemplatePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<TripsPage />} />
      </Routes>
      </Suspense>
      {showNav && <BottomNav />}
      <UpdatePrompt />
    </div>
  );
}
