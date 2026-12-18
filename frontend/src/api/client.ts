import { createContext, useContext } from 'react';
import type { Attempt, CoachState, NewAttempt, Progress, Trace } from './types';

/**
 * Everything the UI needs from the backend. The app runs on the in-memory mock
 * until the FastAPI backend exists; a fetch-based client implementing this same
 * interface replaces it without touching any component.
 */
export interface RetraceApi {
  createAttempt(input: NewAttempt): Promise<{ id: string }>;
  getAttempt(id: string): Promise<Attempt>;
  addTest(attemptId: string, input: string, expected: string): Promise<Attempt>;
  removeTest(attemptId: string, testId: string): Promise<Attempt>;
  /** Starts a build in the background; poll getAttempt for its status. */
  requestVisualization(attemptId: string, testId: string): Promise<Attempt>;
  getTrace(attemptId: string, testId: string): Promise<Trace>;
  getCoach(attemptId: string): Promise<CoachState>;
  revealNextHint(attemptId: string): Promise<CoachState>;
  sendMessage(attemptId: string, text: string): Promise<CoachState>;
  getProgress(): Promise<Progress>;
}

export const ApiContext = createContext<RetraceApi | null>(null);

export function useApi(): RetraceApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used inside an ApiContext provider');
  return api;
}
