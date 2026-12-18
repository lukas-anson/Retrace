import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ApiContext, type RetraceApi } from '../api/client';
import { createMockApi } from '../api/mock/mockApi';
import { routes } from '../routes';

/** Renders the whole app at a path, with a fresh mock backend unless one is passed in. */
export function renderApp(path: string, api: RetraceApi = createMockApi()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  render(
    <ApiContext value={api}>
      <RouterProvider router={router} />
    </ApiContext>,
  );
  return { user, router, api };
}
