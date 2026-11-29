/**
 * Privacy. Copy deck rev 2, applied 2026-11-20.
 *
 * Kennedi chose: describe what is true TODAY, and rewrite when Onboarding
 * ships. So the calculator stores nothing on a server — but a signup address
 * does, now that the form is wired (D52a), and these sections say both.
 *
 * Removal is by email until the in-app delete control is built, so the
 * contact address does real work here — it is the only route someone has.
 *
 * Kennedi read and accepted this page on 2026-11-29; the "Draft, to be
 * reviewed" label is gone.
 */
import { withContactLink } from '../lib/contact';

/*
 * Rewritten 2026-11-29 when Onboarding shipped. Until then the calculator
 * saved nothing and this page said so; that is no longer true, and a privacy
 * page that overstates what is kept private is worse than none.
 *
 * What changed: the business goal and goal list now persist, there is an
 * anonymous id behind them, there is a 90-day window, and deletion is a
 * control in the app rather than an email to Kennedi.
 */
const SECTIONS: Array<{ h: string; body: string[] }> = [
  {
    h: 'Saved',
    body: [
      'Three things, and only if you offer them. Your business goal and the goal names you set up in the calculator. Your email address, if you sign up for notes. And an anonymous id, which is how the calculator recognises you on a later visit — it is not an account, and it carries no name or email.',
    ],
  },
  {
    h: 'Not saved',
    body: [
      'The work itself. Your initiatives, the numbers you put in them, and every result Upshot calculates stay in your browser tab and clear when you close it. They are never sent anywhere.',
    ],
  },
  {
    h: 'Where',
    body: [
      'Supabase, in Canada (Central). Your setup and your email address are held in separate places, with nothing linking one to the other.',
    ],
  },
  {
    h: 'How long',
    body: [
      'Your setup is deleted 90 days after you last saved it, automatically, along with the anonymous id behind it. Your email address stays until you ask to be removed.',
    ],
  },
  {
    h: 'Delete now',
    body: [
      'Your setup: open the calculator, go to Setup, and use "Delete my saved data" at the bottom. It goes immediately and there is no undo.',
      'Your email address: email me and I\u2019ll remove it \u2014 kennedicosma22@outlook.com.',
    ],
  },
  {
    h: 'Email',
    body: [
      'Optional, and it gates nothing. Stored on its own, with no name and nothing linking it to what you did in the calculator. Used only for occasional notes about Upshot, each with an unsubscribe link. Ask to be removed at any time: kennedicosma22@outlook.com.',
    ],
  },
  {
    h: 'Theme',
    body: [
      'A small cookie remembers your light-or-dark choice across upshotpm.app and app.upshotpm.app. It stores that one word and nothing else.',
    ],
  },
  {
    h: 'Analytics and contact',
    body: ['Analytics: none. Upshot doesn\u2019t measure your visit, so there is no cookie banner.', 'Contact: kennedicosma22@outlook.com.'],
  },
];

export function Privacy() {
  return (
    <>
      <section className="hero hero--page">
        <p className="kicker">Last updated December 1, 2026</p>
        <h1 className="display">Privacy</h1>
      </section>
      {SECTIONS.map((s) => (
        <section className="section legal-section" key={s.h} aria-label={s.h}>
          <h2 className="heading">{s.h}</h2>
          {s.body.map((line) => (
            <p className="body-line" key={line}>
              {withContactLink(line)}
            </p>
          ))}
        </section>
      ))}
    </>
  );
}
