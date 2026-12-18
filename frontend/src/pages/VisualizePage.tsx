import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useApi } from '../api/client';
import type { TestCase } from '../api/types';
import { useAttempt } from '../api/useAttempt';
import { CodeView } from '../components/CodeView';
import { outcomeOf } from '../features/tests/testCases';
import { ArrayWindowView } from '../features/visualize/ArrayWindowView';
import { CallStack } from '../features/visualize/CallStack';
import { StepControls } from '../features/visualize/StepControls';
import { TestPicker } from '../features/visualize/TestPicker';
import { useTracePlayer } from '../features/visualize/useTracePlayer';
import styles from './VisualizePage.module.css';

type Tab = 'code' | 'tests';

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

export function VisualizePage() {
  const { attemptId = '', testId = '' } = useParams();
  const api = useApi();
  const navigate = useNavigate();
  const { attempt, error, update } = useAttempt(attemptId);
  const [tab, setTab] = useState<Tab>('code');

  const test = attempt?.tests.find((candidate) => candidate.id === testId);
  const player = useTracePlayer(attemptId, test);
  const { next, prev } = player;

  // Opening a visualization that was never built (e.g. a pasted URL) starts the build.
  const needsBuild = test?.visualization === 'idle';
  useEffect(() => {
    if (needsBuild) update(api.requestVisualization(attemptId, testId));
  }, [needsBuild, api, attemptId, testId, update]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [next, prev]);

  if (error) return <main className={styles.message}>Couldn’t load this attempt: {error.message}</main>;
  if (!attempt) return <main className={styles.message} aria-busy="true" />;
  if (!test) return <main className={styles.message}>This test no longer exists.</main>;

  const pick = (picked: TestCase) => {
    if (picked.visualization === 'idle') update(api.requestVisualization(attemptId, picked.id));
    if (picked.visualization === 'ready') navigate(`/attempts/${attemptId}/tests/${picked.id}/visualize`);
  };

  const addAndBuild = async (input: string, expected: string) => {
    const withTest = await api.addTest(attemptId, input, expected);
    const added = withTest.tests.at(-1);
    if (added) update(api.requestVisualization(attemptId, added.id));
  };

  const failCount = attempt.tests.filter((candidate) => outcomeOf(candidate) === 'fail').length;
  const outcome = outcomeOf(test);
  const { trace, step } = player;

  return (
    <>
      <div className={styles.titleBar}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <Link to={`/attempts/${attemptId}`}>Session</Link> <span aria-hidden="true">/</span>{' '}
          <span aria-current="page">Visualize</span>
        </nav>
        <h1 className={styles.title}>{attempt.problem.title}</h1>
      </div>

      <main className={styles.layout}>
        <div className={styles.leftColumn}>
          <section aria-label="Code and tests" className={styles.panel}>
            <div className={styles.panelHeader}>
              <div role="tablist" aria-label="Left panel" className={styles.tabs}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'code'}
                  className={styles.tab}
                  onClick={() => setTab('code')}
                >
                  Code
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'tests'}
                  className={styles.tab}
                  onClick={() => setTab('tests')}
                >
                  Tests{' '}
                  <span className={styles.badge} data-failing={failCount > 0}>
                    {failCount > 0 ? `${failCount} ✗` : attempt.tests.length}
                  </span>
                </button>
              </div>
              <span className={styles.panelMeta}>
                {tab === 'code' ? (step ? `line ${step.line}` : '') : `${attempt.tests.length} tests`}
              </span>
            </div>
            {tab === 'code' ? (
              <div role="tabpanel" aria-label="Code">
                <CodeView code={attempt.code} highlightedLine={step?.line} tone={step?.isBug ? 'mistake' : 'current'} />
              </div>
            ) : (
              <div role="tabpanel" aria-label="Tests">
                <TestPicker tests={attempt.tests} selectedTestId={test.id} onPick={pick} onAdd={addAndBuild} />
              </div>
            )}
          </section>

          {trace && step && (
            <CallStack
              functionName={trace.functionName}
              input={trace.input}
              step={step}
              previousStep={player.previousStep}
            />
          )}
        </div>

        <section aria-label="What the code is doing" className={styles.stage}>
          {trace && step ? (
            <>
              <div className={styles.noteArea}>
                <div className={styles.tracing}>
                  tracing <span className={styles.tracingInput}>{JSON.stringify(test.input)}</span>{' '}
                  {outcome !== 'unchecked' && (
                    <span data-outcome={outcome}>{outcome === 'fail' ? '✗ fails' : '✓ passes'}</span>
                  )}
                </div>
                {/* Always rendered so the visual below doesn't jump when a bug step adds the label. */}
                <div className={styles.bugLabel} data-visible={step.isBug}>
                  Where it goes wrong
                </div>
                <p aria-live="polite" className={styles.note} data-bug={step.isBug}>
                  {step.note}
                </p>
              </div>
              <div className={styles.visual}>
                <ArrayWindowView input={trace.input} step={step} />
              </div>
              <StepControls
                steps={trace.steps}
                index={player.index}
                isFirst={player.isFirst}
                isLast={player.isLast}
                onPrev={prev}
                onNext={next}
              />
            </>
          ) : (
            <div role="status" className={styles.building}>
              <span className="spinner" aria-hidden="true" />
              Building visualization…
            </div>
          )}
        </section>
      </main>
    </>
  );
}
