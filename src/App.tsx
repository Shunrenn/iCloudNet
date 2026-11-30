import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { Home } from './pages/Home';
import { Lesson } from './pages/Lesson';
import { Quiz } from './pages/Quiz';
import { Lab } from './pages/Lab';
import { Certificate } from './pages/Certificate';

export const App: React.FC = () => {
  return (
    <HashRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/lesson" element={<Lesson />} />
          <Route path="/lesson/:id" element={<Lesson />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="/certificate" element={<Certificate />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </HashRouter>
  );
};
