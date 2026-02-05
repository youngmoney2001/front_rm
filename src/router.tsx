import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './ui/Layout';
import { LandingPage } from './screens/LandingPage';
import { DashboardPage } from './screens/DashboardPage';
import { SquadPage } from './screens/SquadPage';
import { PlayerPage } from './screens/PlayerPage';
import { TacticsPage } from './screens/TacticsPage';
import { AcademyPage } from './screens/AcademyPage';
import { LeaguePage } from './screens/LeaguePage';
import { CalendarPage } from './screens/CalendarPage';
import { MedicalPage } from './screens/MedicalPage';
import { StaffPage } from './screens/StaffPage';
import { FinancesPage } from './screens/FinancesPage';
import { TransfersPage } from './screens/TransfersPage';
import { MatchLivePage } from './screens/MatchLivePage';
import { PressPage } from './screens/PressPage';
import { CareerStartPage } from './screens/CareerStartPage';
import { CareerProfilePage } from './screens/CareerProfilePage';
import { CoachCareerPage } from './screens/CoachCareerPage';
import { InboxPage } from './screens/InboxPage';
import { ClubPage } from './screens/ClubPage';

export const AppRouter = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/landing" replace />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/club" element={<ClubPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/career/profile" element={<CareerProfilePage />} />
        <Route path="/career/coach" element={<CoachCareerPage />} />
        <Route path="/career/new" element={<CareerStartPage />} />
        <Route path="/squad" element={<SquadPage />} />
        <Route path="/players/:playerId" element={<PlayerPage />} />
        <Route path="/tactics" element={<TacticsPage />} />
        <Route path="/academy" element={<AcademyPage />} />
        <Route path="/league" element={<LeaguePage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/medical" element={<MedicalPage />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route path="/finances" element={<FinancesPage />} />
        <Route path="/transfers" element={<TransfersPage />} />
        <Route path="/matches/:matchId/live" element={<MatchLivePage />} />
        <Route path="/press" element={<PressPage />} />
        <Route path="/inbox" element={<InboxPage />} />
      </Routes>
    </Layout>
  );
};

