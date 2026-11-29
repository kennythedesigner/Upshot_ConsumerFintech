/**
 * Onboarding (D52, D52b, D52c). Two inputs and some explanation.
 *
 * What it saves (D53b): the business goal and the goal/OKR list, and nothing
 * else. Initiatives stay in this tab's session (D57). That narrow scope is the
 * whole reason the RLS surface is small enough to reason about.
 *
 * D52c is explicit that a failed save is a failed save: there is no local
 * fallback and no silent retry, so every failure comes back as a sentence the
 * PM can act on, with their typing still on screen. The data layer already
 * sorts failures into offline / not_signed_in / invalid / server and writes
 * those sentences; this screen's job is to show them, not to invent its own.
 *
 * Re-submitting updates the same row rather than making a second portfolio
 * (D58), so this screen is reachable again later from the top bar — a goal
 * list you can never edit would be worse than no goal list.
 */
import { LIMITS } from '@data';
import { useEffect, useRef, useState } from 'react';
import type { Goal } from '@engine';

export interface OnboardingDraft {
  businessGoal: string;
  goals: Array<{ id: string; name: string }>;
}

export type SaveState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'error'; message: string; problems?: string[] }
  | { kind: 'unconfigured' };

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : // Fall back to a v4-shaped id so cleanOnboarding's UUID check still passes.
      '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (Number(c) ^ (Math.floor(Math.random() * 256) & (15 >> (Number(c) / 4)))).toString(16),
      );

/**
 * Which rows repeat a name already above them, ignoring capitals (D59).
 *
 * Only the later row is flagged, not both. Marking the original as a duplicate
 * too leaves the PM to work out which of two identical rows is the one to
 * remove; flagging the second says it plainly.
 */
export function laterDuplicates(goals: Array<{ id: string; name: string }>): Set<string> {
  const seen = new Set<string>();
  const flagged = new Set<string>();
  for (const g of goals) {
    const key = g.name.trim().toLocaleLowerCase();
    if (!key) continue;
    if (seen.has(key)) flagged.add(g.id);
    seen.add(key);
  }
  return flagged;
}

export function OnboardingScreen({
  draft,
  onChange,
  onSave,
  state,
  savedGoals,
  onDone,
  children,
}: {
  draft: OnboardingDraft;
  onChange: (next: OnboardingDraft) => void;
  onSave: () => void;
  state: SaveState;
  savedGoals: Goal[];
  onDone: () => void;
  /** The "Your data" section, passed in so this screen stays about the form. */
  children?: React.ReactNode;
}) {
  const [addedId, setAddedId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLInputElement>());

  // A new row is no use if you then have to go and click it.
  useEffect(() => {
    if (addedId) {
      rowRefs.current.get(addedId)?.focus();
      setAddedId(null);
    }
  }, [addedId]);

  const dupes = laterDuplicates(draft.goals);
  const atLimit = draft.goals.length >= LIMITS.goalCount;
  const goalLeft = LIMITS.businessGoal - draft.businessGoal.length;
  const busy = state.kind === 'saving' || state.kind === 'loading';

  const setGoal = (id: string, name: string) =>
    onChange({ ...draft, goals: draft.goals.map((g) => (g.id === id ? { ...g, name } : g)) });

  const addGoal = () => {
    const id = newId();
    onChange({ ...draft, goals: [...draft.goals, { id, name: '' }] });
    setAddedId(id);
  };

  const removeGoal = (id: string) =>
    onChange({ ...draft, goals: draft.goals.filter((g) => g.id !== id) });

  return (
    <main className="onboarding">
      <div className="onboarding-inner">
        <header className="onboarding-head">
          <h1 className="onboarding-title">Set up your portfolio</h1>
          <p className="onboarding-lede">
            Two things, both optional. They shape how the dashboard groups your work; neither
            changes a single number.
          </p>
        </header>

        {state.kind === 'unconfigured' && (
          <p className="app-notice" role="status">
            This build has nowhere to save to, so nothing here will persist. Everything else in the
            calculator works as normal.
          </p>
        )}

        <section className="onboarding-section" aria-labelledby="ob-goal-h">
          <h2 className="onboarding-h" id="ob-goal-h">
            Business goal
          </h2>
          <p className="onboarding-help">
            What this portfolio is trying to move this quarter or this year. It sits at the top of
            the dashboard, so whoever reads the numbers can see what they were meant to serve.
          </p>
          <label className="field-label" htmlFor="ob-goal">
            Your business goal
          </label>
          <textarea
            id="ob-goal"
            className="control onboarding-textarea"
            rows={3}
            value={draft.businessGoal}
            maxLength={LIMITS.businessGoal}
            placeholder="Cut avoidable support contacts without losing fee revenue."
            aria-describedby="ob-goal-count"
            onChange={(e) => onChange({ ...draft, businessGoal: e.target.value })}
          />
          <p className="field-helper" id="ob-goal-count">
            Optional. {goalLeft} characters left.
          </p>
        </section>

        <section className="onboarding-section" aria-labelledby="ob-goals-h">
          <h2 className="onboarding-h" id="ob-goals-h">
            Goals to tag with
          </h2>
          <p className="onboarding-help">
            A short list, up to {LIMITS.goalCount}. Each initiative can carry one, and the dashboard
            subtotals by them. Keep them to the handful you actually prioritise against — a long
            list makes the subtotals meaningless.
          </p>

          {draft.goals.length === 0 ? (
            <p className="onboarding-empty">No goals yet.</p>
          ) : (
            <ul className="goal-list">
              {draft.goals.map((g, n) => {
                const clash = dupes.has(g.id);
                return (
                  <li className="goal-row" key={g.id}>
                    <label className="visually-hidden" htmlFor={`ob-goal-${g.id}`}>
                      Goal {n + 1}
                    </label>
                    <input
                      id={`ob-goal-${g.id}`}
                      className="control"
                      type="text"
                      value={g.name}
                      maxLength={LIMITS.goalName}
                      placeholder="Trust"
                      aria-describedby={clash ? `ob-goal-${g.id}-dupe` : undefined}
                      ref={(el) => {
                        if (el) rowRefs.current.set(g.id, el);
                        else rowRefs.current.delete(g.id);
                      }}
                      onChange={(e) => setGoal(g.id, e.target.value)}
                    />
                    <button
                      type="button"
                      className="text-button goal-remove"
                      onClick={() => removeGoal(g.id)}
                    >
                      Remove<span className="visually-hidden"> goal {n + 1}</span>
                    </button>
                    {clash && (
                      <p className="field-error" id={`ob-goal-${g.id}-dupe`}>
                        Already on the list.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            className="button button--secondary"
            onClick={addGoal}
            disabled={atLimit}
          >
            Add a goal
          </button>
          {atLimit && (
            <p className="field-helper">
              That&apos;s {LIMITS.goalCount}, the most a list can hold. Remove one to add another.
            </p>
          )}
        </section>

        <section className="onboarding-section" aria-labelledby="ob-defs-h">
          <h2 className="onboarding-h" id="ob-defs-h">
            What the words mean
          </h2>
          <p className="onboarding-help">
            Nothing to fill in here — just the four terms the calculator uses, so they mean the same
            thing to you as they do to it.
          </p>
          <dl className="defs">
            <div>
              <dt>Value now</dt>
              <dd>
                Money that moves this month because behaviour changed — a fee paid or given up, a
                purchase made. It can be negative, and often should be.
              </dd>
            </div>
            <div>
              <dt>Value later</dt>
              <dd>
                Money from someone staying who would otherwise have left, counted at what an account
                is worth per month. Small lifts here move large totals.
              </dd>
            </div>
            <div>
              <dt>Value saved</dt>
              <dd>Cost you stop paying — a support contact avoided, a manual step removed.</dd>
            </div>
            <div>
              <dt>Lift</dt>
              <dd>
                The change in behaviour, in percentage points of the people who see it. Not a
                percentage of a percentage.
              </dd>
            </div>
            <div>
              <dt>Confidence</dt>
              <dd>
                How sure you are, which sets how wide the range is: ±25% at high, ±50% at medium,
                ±75% at low. It is the honesty dial, not a score.
              </dd>
            </div>
          </dl>
        </section>

        {state.kind === 'error' && (
          <div className="onboarding-error" role="alert">
            <p>{state.message}</p>
            {state.problems && state.problems.length > 0 && (
              <ul>
                {state.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="onboarding-actions">
          <button
            type="button"
            className="button button--primary"
            onClick={onSave}
            disabled={busy || state.kind === 'unconfigured'}
          >
            {state.kind === 'saving' ? 'Saving…' : 'Save and continue'}
          </button>
          <button type="button" className="text-button" onClick={onDone}>
            {savedGoals.length > 0 ? 'Back to the dashboard' : 'Skip for now'}
          </button>
          <p className="onboarding-status" role="status">
            {state.kind === 'saved' && 'Saved.'}
            {state.kind === 'loading' && 'Looking for your saved setup…'}
          </p>
        </div>

        {children}
      </div>
    </main>
  );
}
