import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { AttemptPage } from './pages/AttemptPage';
import { StartPage } from './pages/StartPage';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <StartPage /> },
      { path: '/attempts/:attemptId', element: <AttemptPage /> },
    ],
  },
];
