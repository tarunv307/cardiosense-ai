import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CardioProvider } from '@/context/CardioContext';
import { LandingPage } from '@/pages/LandingPage';
import { ProductOverviewPage } from '@/pages/ProductOverviewPage';
import { AboutPage, HowItWorksPage, PrivacyPage, SafetyPage, TermsPage } from '@/pages/InfoPages';
import { LoginPage, SignupPage } from '@/pages/AuthPages';
import { DashboardOverviewPage } from '@/pages/DashboardOverviewPage';
import { LiveEcgPage } from '@/pages/LiveEcgPage';
import { HealthInsightsPage } from '@/pages/HealthInsightsPage';
import { AlertsPage } from '@/pages/AlertsPage';
import { SosManagementPage } from '@/pages/SosManagementPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { CaretakersPage } from '@/pages/CaretakersPage';
import { DevicePage } from '@/pages/DevicePage';
import { SettingsPage } from '@/pages/SettingsPage';

export function App() {
  return (
    <CardioProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/product" element={<ProductOverviewPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/safety" element={<SafetyPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          <Route path="/dashboard" element={<DashboardOverviewPage />} />
          <Route path="/dashboard/live-ecg" element={<LiveEcgPage />} />
          <Route path="/dashboard/health-insights" element={<HealthInsightsPage />} />
          <Route path="/dashboard/alerts" element={<AlertsPage />} />
          <Route path="/dashboard/sos" element={<SosManagementPage />} />
          <Route path="/dashboard/reports" element={<ReportsPage />} />
          <Route path="/dashboard/caretakers" element={<CaretakersPage />} />
          <Route path="/dashboard/device" element={<DevicePage />} />
          <Route path="/dashboard/settings" element={<SettingsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </CardioProvider>
  );
}

export default App;
