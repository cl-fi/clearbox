// frontend/src/App.tsx
import { Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage.js';
import OrganizerLayout from './layouts/OrganizerLayout.js';
import ParticipantLayout from './layouts/ParticipantLayout.js';
import OrganizerDashboard from './pages/OrganizerDashboard.js';
import CreateCompetition from './pages/CreateCompetition.js';
import ManageCompetition from './pages/ManageCompetition.js';
import CompetitionDirectory from './pages/CompetitionDirectory.js';
import CompetitionResults from './pages/CompetitionResults.js';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/organizer" element={<OrganizerLayout />}>
        <Route index element={<OrganizerDashboard />} />
        <Route path="create" element={<CreateCompetition />} />
        <Route path="competition/:id" element={<ManageCompetition />} />
      </Route>
      <Route path="/participant" element={<ParticipantLayout />}>
        <Route index element={<CompetitionDirectory />} />
        <Route path="competition/:id" element={<CompetitionResults />} />
      </Route>
    </Routes>
  );
}
