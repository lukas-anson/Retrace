import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { ProgressPage } from './pages/ProgressPage';
import { SessionPage } from './pages/SessionPage';
import { StartPage } from './pages/StartPage';
import { VisualizePage } from './pages/VisualizePage';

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
