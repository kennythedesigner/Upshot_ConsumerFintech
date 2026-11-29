/**
 * Screens are addressed by a plain #name, so links can be bookmarked and sent:
 *   #welcome              the first-visit welcome (D52)
 *   #onboarding           business goal and the goal/OKR list (D52b)
 *   #dashboard            the dashboard (home); #initiatives still opens it
 *   #new                  a new initiative
 *   #edit-<initiative id> an existing one
 *   #compare              A vs B
 * Plain names only (letters, digits, hyphens): embedded previews pass nothing else.
 */

export type Route =
  | { screen: 'welcome' }
  | { screen: 'onboarding' }
  | { screen: 'dashboard' }
  | { screen: 'new' }
  | { screen: 'edit'; id: string }
  | { screen: 'compare' };

export const HOME: Route = { screen: 'dashboard' };

export function parseHash(hash: string): Route {
  const name = hash.replace(/^#/, '');
  if (name === 'welcome') return { screen: 'welcome' };
  if (name === 'onboarding') return { screen: 'onboarding' };
  if (name === 'new') return { screen: 'new' };
  if (name === 'compare') return { screen: 'compare' };
  const edit = /^edit-([A-Za-z0-9-]+)$/.exec(name);
  if (edit?.[1]) return { screen: 'edit', id: edit[1] };
  return HOME;
}

export function toHash(route: Route): string {
  switch (route.screen) {
    case 'welcome':
      return '#welcome';
    case 'onboarding':
      return '#onboarding';
    case 'dashboard':
      return '#dashboard';
    case 'new':
      return '#new';
    case 'edit':
      return `#edit-${route.id}`;
    case 'compare':
      return '#compare';
  }
}

export const sameRoute = (a: Route, b: Route): boolean => toHash(a) === toHash(b);
