# Retrace front end

React 19 + TypeScript + Vite. Runs entirely on an in-memory mock backend until the API exists.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest + Testing Library
npm run lint         # oxlint
npm run format       # Prettier
npm run build        # type-check and production build
```

## Where things live

- `src/api/client.ts`: the `RetraceApi` interface, the only contract between UI and backend.
- `src/api/mock/`: the in-memory implementation. `slidingWindow.ts` mirrors the sample attempt's Python so outputs and traces are real; the backend replaces it with the sandboxed tracer.
- `src/pages/`: one component per route. `src/features/`: pieces used by those pages.

To connect the real backend, write a fetch-based `RetraceApi` and pass it to `ApiContext` in `main.tsx` instead of `createMockApi()`.
