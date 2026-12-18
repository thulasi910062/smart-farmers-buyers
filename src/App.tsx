/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlobalVoiceAssistant } from './components/GlobalVoiceAssistant';
import { AutoPageTranslator } from './components/AutoPageTranslator';
import { LanguageWelcomeModal } from './components/LanguageWelcomeModal';

import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { FarmerRegisterPage } from './pages/FarmerRegisterPage';
import { BuyerRegisterPage } from './pages/BuyerRegisterPage';
import { ContactPage } from './pages/ContactPage';

import { FarmerDashboardPage } from './pages/FarmerDashboardPage';
import { BuyerDashboardPage } from './pages/BuyerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { FarmerProfilePage } from './pages/FarmerProfilePage';
import { BuyerProfilePage } from './pages/BuyerProfilePage';
import { LandManagementPage } from './pages/LandManagementPage';
import { CropManagementPage } from './pages/CropManagementPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { CropCalendarPage } from './pages/CropCalendarPage';
import { HarvestPlanningPage } from './pages/HarvestPlanningPage';

import { AiFarmingGuidePage } from './pages/AiFarmingGuidePage';
import { SoilAnalysisPage } from './pages/SoilAnalysisPage';
import { CropRecommendationPage } from './pages/CropRecommendationPage';
import { SeedRecommendationPage } from './pages/SeedRecommendationPage';
import { DiseaseDetectionPage } from './pages/DiseaseDetectionPage';
import { WeatherAdvisoryPage } from './pages/WeatherAdvisoryPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';

import { MarketplacePage } from './pages/MarketplacePage';
import { CropDetailsPage } from './pages/CropDetailsPage';
import { FindFarmersPage } from './pages/FindFarmersPage';
import { FindBuyersPage } from './pages/FindBuyersPage';
import { BuyerRequirementsPage } from './pages/BuyerRequirementsPage';
import { PriceComparisonPage } from './pages/PriceComparisonPage';
import { VideoCallsPage } from './pages/VideoCallsPage';
import { DigitalAgreementsPage } from './pages/DigitalAgreementsPage';
import { AdvancePaymentsPage } from './pages/AdvancePaymentsPage';
import { OrdersPage } from './pages/OrdersPage';
import { NotificationsPage } from './pages/NotificationsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public & Auth */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register/farmer" element={<FarmerRegisterPage />} />
              <Route path="/register/buyer" element={<BuyerRegisterPage />} />
              <Route path="/contact" element={<ContactPage />} />

              {/* Dashboards & Profiles */}
              <Route path="/farmer/dashboard" element={<FarmerDashboardPage />} />
              <Route path="/buyer/dashboard" element={<BuyerDashboardPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/farmer/profile" element={<FarmerProfilePage />} />
              <Route path="/buyer/profile" element={<BuyerProfilePage />} />

              {/* Farm Operations */}
              <Route path="/farmer/land" element={<LandManagementPage />} />
              <Route path="/farmer/crops" element={<CropManagementPage />} />
              <Route path="/farmer/expenses" element={<ExpensesPage />} />
              <Route path="/farmer/calendar" element={<CropCalendarPage />} />
              <Route path="/farmer/harvest-planning" element={<HarvestPlanningPage />} />

              {/* AI Farming Suite & Voice Assistant */}
              <Route path="/ai/guide" element={<AiFarmingGuidePage />} />
              <Route path="/ai/soil-analysis" element={<SoilAnalysisPage />} />
              <Route path="/ai/crop-recommendation" element={<CropRecommendationPage />} />
              <Route path="/ai/seed-recommendation" element={<SeedRecommendationPage />} />
              <Route path="/ai/disease-detection" element={<DiseaseDetectionPage />} />
              <Route path="/ai/weather-advisory" element={<WeatherAdvisoryPage />} />
              <Route path="/voice-assistant" element={<VoiceAssistantPage />} />

              {/* Marketplace & Direct Trade */}
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/marketplace/:listingId" element={<CropDetailsPage />} />
              <Route path="/find-farmers" element={<FindFarmersPage />} />
              <Route path="/find-buyers" element={<FindBuyersPage />} />
              <Route path="/buyer-requirements" element={<BuyerRequirementsPage />} />
              <Route path="/price-comparison" element={<PriceComparisonPage />} />
              <Route path="/video-calls" element={<VideoCallsPage />} />
              <Route path="/agreements" element={<DigitalAgreementsPage />} />
              <Route path="/payments" element={<AdvancePaymentsPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <AutoPageTranslator />
            <LanguageWelcomeModal />
            <GlobalVoiceAssistant />
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
