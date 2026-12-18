import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { ApiContext } from './api/client';
import { createMockApi } from './api/mock/mockApi';
import { routes } from './routes';
import './styles/global.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('index.html is missing the #root element');

// Swap createMockApi() for the HTTP client once the backend exists.
const api = createMockApi();
const router = createBrowserRouter(routes);

createRoot(rootElement).render(
  <StrictMode>
    <ApiContext value={api}>
      <RouterProvider router={router} />
    </ApiContext>
  </StrictMode>,
);
