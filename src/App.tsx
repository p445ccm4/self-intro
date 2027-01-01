import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Home } from './pages/Home';
import { JourneyPage } from './pages/JourneyPage';
import { DetailPage } from './pages/DetailPage';
import { MockupPage } from './pages/MockupPage';
import { AdminPage } from './pages/AdminPage';
import { ThemeProvider } from './utils/theme';
import { Analytics } from "@vercel/analytics/react";

function AppLayout() {
  const { pathname } = useLocation();
  const isKeynote = pathname === '/';

  return (
    <div
      className={`site-shell min-h-screen overflow-x-hidden transition-colors duration-300 ${
        isKeynote
          ? 'bg-[var(--kn-bg)] text-[var(--kn-text)]'
          : 'text-bea-text-primary'
      }`}
    >
      {!isKeynote && (
        <div className="site-backdrop" aria-hidden>
          <div className="site-backdrop-fill" />
          <div className="site-mist" />
        </div>
      )}
      <div className="site-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/journey" element={<JourneyPage />} />
          <Route path="/mockup" element={<MockupPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/project/:id" element={<DetailPage />} />
          <Route path="/experience/:id" element={<DetailPage />} />
          <Route path="/education/:id" element={<DetailPage />} />
        </Routes>
      </div>
      <Analytics />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AppLayout />
      </Router>
    </ThemeProvider>
  );
}

export default App;
