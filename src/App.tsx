import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { NetworkBackground } from './components/layout/NetworkBackground';
import { HistoryProvider } from './hooks/useHistory';
import { ServersProvider } from './hooks/useServers';
import { SettingsProvider } from './hooks/useSettings';
import { SpeedTestProvider } from './hooks/useSpeedTest';
import { AboutPage } from './pages/AboutPage';
import { ComparePage } from './pages/ComparePage';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { IspPage } from './pages/IspPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ServersPage } from './pages/ServersPage';
import { SettingsPage } from './pages/SettingsPage';
import { ShareResultPage } from './pages/ShareResultPage';
import { SpeedTestPage } from './pages/SpeedTestPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <SettingsProvider>
      <HistoryProvider>
        <ServersProvider>
          <SpeedTestProvider>
            <BrowserRouter>
              <ScrollToTop />
              <div className="relative z-0 flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
                <NetworkBackground />
                <Navbar />
                <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/test" element={<SpeedTestPage />} />
                    <Route path="/diagnostics" element={<DiagnosticsPage />} />
                    <Route path="/servers" element={<ServersPage />} />
                    <Route path="/isp" element={<IspPage />} />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/compare" element={<ComparePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/result/:id" element={<ShareResultPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
                <Footer />
              </div>
            </BrowserRouter>
          </SpeedTestProvider>
        </ServersProvider>
      </HistoryProvider>
    </SettingsProvider>
  );
};

export default App;
