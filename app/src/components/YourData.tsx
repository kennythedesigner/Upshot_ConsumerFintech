/**
 * "Your data" (D62). What Upshot has saved, how long it keeps it, and the way
 * to delete it now.
 *
 * Until this existed, the Privacy page told people to email Kennedi to be
 * removed — a personal inbox standing in for a feature. This is the feature.
 *
 * Deletion has no undo (D62), so it asks first. The confirm is a second button
 * rather than a window.confirm so the warning can say what actually goes and
 * what doesn't, and so "Keep it" is the easy, default-looking choice. The
 * destructive action is a plain secondary button: the design system's one red
 * exception is the invalid-email state, and red here would be a judgement
 * about a choice the PM is entitled to make.
 */
import { useState } from 'react';

export type DeleteState =
  | { kind: 'idle' }
  | { kind: 'confirming' }
  | { kind: 'deleting' }
  | { kind: 'done' }
  | { kind: 'error'; message: string };

export function YourData({
  state,
  onConfirm,
  onCancel,
  onAsk,
  configured,
}: {
  state: DeleteState;
  onConfirm: () => void;
  onCancel: () => void;
  onAsk: () => void;
  configured: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="onboarding-section your-data" aria-labelledby="ob-data-h">
      <h2 className="onboarding-h" id="ob-data-h">
        Your data
      </h2>

      <p className="onboarding-help">
        Upshot saves your business goal and your goal list, and nothing else. The initiatives you
        enter, their numbers and their results never leave this browser tab.
      </p>

      <button
        type="button"
        className="text-button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Hide the detail' : 'What exactly is saved?'}
      </button>

      {open && (
        <ul className="data-detail">
          <li>
            <strong>Saved on a server:</strong> your business goal, your goal names, and an
            anonymous id that is how Upshot knows a returning visitor is you. No name, no email, no
            account.
          </li>
          <li>
            <strong>Never saved:</strong> initiatives, consumer numbers, costs, confidence,
            results — all of it stays in this tab and goes when you close it.
          </li>
          <li>
            <strong>How long:</strong> 90 days after you last saved. After that it is deleted
            automatically, along with the anonymous id.
          </li>
          <li>
            <strong>Where:</strong> Supabase, in Canada (Central).
          </li>
        </ul>
      )}

      {state.kind === 'done' ? (
        <p className="data-done" role="status">
          Deleted. Your business goal and goals are gone from the server, and this browser is signed
          out of the anonymous session.
        </p>
      ) : state.kind === 'confirming' ? (
        <div className="data-confirm" role="group" aria-labelledby="ob-confirm-h">
          <p className="data-confirm-h" id="ob-confirm-h">
            Delete your saved business goal and goal list?
          </p>
          <p className="data-confirm-note">
            This can&apos;t be undone. Any initiatives open in this tab stay where they are, but
            they will no longer be tagged with goals.
          </p>
          <div className="data-confirm-actions">
            <button type="button" className="button button--secondary" onClick={onConfirm}>
              Yes, delete it
            </button>
            <button type="button" className="button button--primary" onClick={onCancel}>
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="button button--secondary"
          onClick={onAsk}
          disabled={!configured || state.kind === 'deleting'}
        >
          {state.kind === 'deleting' ? 'Deleting…' : 'Delete my saved data'}
        </button>
      )}

      {state.kind === 'error' && (
        <p className="data-error" role="alert">
          {state.message}
        </p>
      )}
    </section>
  );
}
