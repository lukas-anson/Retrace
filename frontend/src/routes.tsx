import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { AttemptPage } from './pages/AttemptPage';
import { AttemptsPage } from './pages/AttemptsPage';
import { StartPage } from './pages/StartPage';
import { VisualizePage } from './pages/VisualizePage';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <StartPage /> },
      { path: '/attempts', element: <AttemptsPage /> },
      { path: '/attempts/:attemptId', element: <AttemptPage /> },
      { path: '/attempts/:attemptId/visualize', element: <VisualizePage /> },
    ],
  },
];
