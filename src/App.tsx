import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudioLayout } from './components/layout/StudioLayout';
import { AIBehindScenesPage } from './pages/AIBehindScenesPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { InteractiveLabPage } from './pages/InteractiveLabPage';
import { RealWorldApplicationsPage } from './pages/RealWorldApplicationsPage';

export default function App() {
  return (
    <BrowserRouter>
      <StudioLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/how-it-works" replace />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/ai-behind-the-scenes" element={<AIBehindScenesPage />} />
          <Route path="/lab" element={<InteractiveLabPage />} />
          <Route path="/real-world" element={<RealWorldApplicationsPage />} />
          <Route path="*" element={<Navigate to="/how-it-works" replace />} />
        </Routes>
      </StudioLayout>
    </BrowserRouter>
  );
}
