/**
 * Welcome (D52). The first thing a visitor sees, so the tool opens with a
 * sentence about what it does rather than a form.
 *
 * Two ways forward, and neither is a gate: Onboarding is the recommended path
 * because the goal list makes the dashboard worth reading, but "Go straight to
 * the calculator" is always there. D52 is explicit that results are never held
 * behind either screen.
 *
 * The copy repeats D02 rather than selling: this thing is directional, and it
 * doesn't pick a winner. Someone who arrived from upshotpm.app has read the
 * pitch already; this is the shorter, plainer version of the same claim.
 *
 * No lockup on the page: the top bar is still above it, and two marks a few
 * pixels apart reads as a mistake. The title carries the screen.
 */
export function WelcomeScreen({
  onStart,
  onSkip,
}: {
  onStart: () => void;
  onSkip: () => void;
}) {
  return (
    <main className="welcome">
      <div className="welcome-inner">
        <h1 className="welcome-title">Compare initiatives before you build them.</h1>

        <p className="welcome-lede">
          Upshot turns the assumptions behind a product decision into dollars, with a range around
          every figure. It is directional, not predictive, and it never names a winner — the
          judgement stays yours.
        </p>

        <ol className="welcome-steps">
          <li>
            <span className="welcome-step-n" aria-hidden="true">
              1
            </span>
            <span>
              <strong>Describe the change.</strong> Who it touches, what you expect to shift, and
              what it costs to build and run.
            </span>
          </li>
          <li>
            <span className="welcome-step-n" aria-hidden="true">
              2
            </span>
            <span>
              <strong>Say how sure you are.</strong> Confidence sets the width of the range, so a
              guess looks like a guess.
            </span>
          </li>
          <li>
            <span className="welcome-step-n" aria-hidden="true">
              3
            </span>
            <span>
              <strong>Put two side by side.</strong> The comparison and the dashboard show where
              they differ, including where the ranges overlap.
            </span>
          </li>
        </ol>

        <div className="welcome-actions">
          <button type="button" className="button button--primary" onClick={onStart}>
            Set up your portfolio
          </button>
          <button type="button" className="text-button" onClick={onSkip}>
            Go straight to the calculator
          </button>
        </div>

        <p className="welcome-note">
          Setting up takes a minute and is optional. It saves a business goal and a short list of
          goals to tag initiatives with, so the dashboard can group them. You can do it later, or
          not at all.
        </p>
      </div>
    </main>
  );
}
