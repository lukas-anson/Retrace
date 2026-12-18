import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { ProgressPage } from './pages/ProgressPage';
import { SessionPage } from './pages/SessionPage';
import { StartPage } from './pages/StartPage';
import { VisualizePage } from './pages/VisualizePage';

// Shared by the browser router in main.tsx and memory routers in tests.
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <StartPage /> },
      { path: '/attempts/:attemptId', element: <SessionPage /> },
      { path: '/attempts/:attemptId/tests/:testId/visualize', element: <VisualizePage /> },
      { path: '/progress', element: <ProgressPage /> },
    ],
  },
];
