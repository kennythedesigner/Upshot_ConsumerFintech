/**
 * The Onboarding screen's conversation with Supabase, kept out of App.tsx.
 *
 * Everything here returns rather than throws, so the screen always has a
 * sentence to show. D52c: a failed save is a failed save — there is no local
 * fallback and nothing is retried behind the PM's back.
 */
import {
  deleteMyData,
  ensureVisitor,
  loadOnboarding,
  saveOnboarding,
  type OnboardingData,
} from '@data';
import type { Goal } from '@engine';
import { TURNSTILE_SITE_KEY, getClient } from './supabase';

export interface LoadOutcome {
  kind: 'ok' | 'error' | 'unconfigured';
  data?: OnboardingData | null;
  message?: string;
}

export interface SaveOutcome {
  kind: 'ok' | 'error' | 'unconfigured';
  goals?: Goal[];
  portfolioId?: string;
  message?: string;
  problems?: string[];
}

/**
 * The Turnstile token for this attempt, when a CAPTCHA is configured (D58).
 *
 * Turnstile is loaded by the page only if VITE_TURNSTILE_SITE_KEY is set, so
 * with no key this resolves undefined and sign-in goes ahead unchallenged —
 * which is exactly what must happen until the key exists, because enabling the
 * CAPTCHA in Supabase before the client sends a token breaks anonymous sign-in
 * outright.
 */
async function captchaToken(): Promise<string | undefined> {
  if (!TURNSTILE_SITE_KEY) return undefined;
  const turnstile = (globalThis as { turnstile?: { execute?: (el: string, o: object) => Promise<string> } })
    .turnstile;
  if (!turnstile?.execute) return undefined;
  try {
    return await turnstile.execute('#turnstile', { sitekey: TURNSTILE_SITE_KEY });
  } catch {
    // A CAPTCHA that fails to run shouldn't be reported as a save failure the
    // PM can act on. Let the attempt proceed; Supabase decides.
    return undefined;
  }
}

/** Sign the visitor in (D58) and fetch whatever they saved before. */
export async function load(): Promise<LoadOutcome> {
  const client = getClient();
  if (!client) return { kind: 'unconfigured' };

  const visitor = await ensureVisitor(client, { captchaToken: await captchaToken() });
  if (!visitor.ok) return { kind: 'error', message: visitor.error.message };

  const found = await loadOnboarding(client);
  if (!found.ok) return { kind: 'error', message: found.error.message };
  return { kind: 'ok', data: found.value };
}

/**
 * Save the business goal and the goal list. Called on submit, never on a
 * keystroke (checklist 4: rate limiting).
 *
 * The goals come back built from what was sent rather than re-read from the
 * database: save_onboarding runs in one transaction and returns the portfolio
 * id, so a successful call means the rows are exactly what went in. A second
 * round trip would only add a way to fail.
 */
export async function save(input: {
  businessGoal: string;
  goals: Array<{ id: string; name: string }>;
}): Promise<SaveOutcome> {
  const client = getClient();
  if (!client) return { kind: 'unconfigured' };

  const visitor = await ensureVisitor(client, { captchaToken: await captchaToken() });
  if (!visitor.ok) return { kind: 'error', message: visitor.error.message };

  const named = input.goals.filter((g) => g.name.trim() !== '');
  const result = await saveOnboarding(client, {
    businessGoal: input.businessGoal,
    goals: named,
  });
  if (!result.ok) {
    return { kind: 'error', message: result.error.message, problems: result.error.problems };
  }

  const goals: Goal[] = named.map((g, n) => ({
    id: g.id,
    portfolio_id: result.value.portfolioId,
    name: g.name.trim(),
    sort_order: n,
  }));
  return { kind: 'ok', goals, portfolioId: result.value.portfolioId };
}

/**
 * Delete this visitor's saved portfolio and goals (D62), then drop the local
 * session so the browser isn't left holding a token for data that is gone.
 *
 * The sign-out is deliberate and comes second: if the delete fails, the PM
 * keeps their session and can try again. Signing out first would strand them.
 */
export async function deleteEverything(): Promise<SaveOutcome> {
  const client = getClient();
  if (!client) return { kind: 'unconfigured' };

  const visitor = await ensureVisitor(client, { captchaToken: await captchaToken() });
  if (!visitor.ok) return { kind: 'error', message: visitor.error.message };

  const gone = await deleteMyData(client);
  if (!gone.ok) return { kind: 'error', message: gone.error.message };

  try {
    await client.auth.signOut();
  } catch {
    // The rows are already gone, which is what was promised. A stale token in
    // this browser is the sweep's problem, not something to report as failure.
  }
  return { kind: 'ok', goals: [] };
}
