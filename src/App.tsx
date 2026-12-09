import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useSettings } from './hooks/data';
import { ArchivePage } from './pages/ArchivePage';
import { NewTripPage } from './pages/NewTripPage';
import { ReviewPage } from './pages/ReviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatePage } from './pages/TemplatePage';
import { TemplatesPage } from './pages/TemplatesPage';
import { TripPage } from './pages/TripPage';
import { TripsPage } from './pages/TripsPage';
import { BottomNav } from './ui/BottomNav';
import { UpdatePrompt } from './ui/UpdatePrompt';
import { applyTheme } from './ui/theme';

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

  const showNav = NAV_PATHS.includes(pathname);

  return (
    <div className="mx-auto min-h-dvh max-w-xl">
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
      {showNav && <BottomNav />}
      <UpdatePrompt />
    </div>
  );
}
