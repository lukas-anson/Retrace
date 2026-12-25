import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { StartPage } from './pages/StartPage';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [{ path: '/', element: <StartPage /> }],
  },
];
