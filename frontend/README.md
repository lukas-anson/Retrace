# Retrace front end

React 19 + TypeScript + Vite. It has no mock data: a screen is added only once the backend behind it works.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest + Testing Library
npm run lint         # oxlint
npm run format       # Prettier
npm run build        # type-check and production build
```

## Where things live

- `src/pages/`: one component per route, listed in `src/routes.tsx`.
- `src/components/`: shared pieces, such as the layout, the coach panel, the CodeMirror editor and the visualization's drawings and controls.
- `src/api/`: requests to the backend, and the hooks that hold their state.

In development, Vite forwards `/api` to the backend on port 8000 (see `vite.config.ts`).
