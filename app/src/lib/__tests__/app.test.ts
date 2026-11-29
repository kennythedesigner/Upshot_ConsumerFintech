import { calculateInitiative, calculatePortfolio, createInitiative, createPortfolio, type HorizonMonths } from '@engine';
import { laterDuplicates } from '../../screens/OnboardingScreen';
import { describe, expect, it } from 'vitest';
import { workedExample, workedExampleB, workedPair } from '../example';
import { formatForInput, money, parseNumberInput, percent, signedMoney } from '../numbers';
import { parseHash, toHash } from '../router';
import { normalize, removeInitiative, restoreInitiative, upsertInitiative } from '../session';
import { OTHER, assignColors } from '../series';
import { niceTicks } from '../../components/RangeChart';
import { sortInitiatives } from '../../screens/DashboardScreen';

describe('reading typed numbers', () => {
  it('accepts the ways people actually type', () => {
    expect(parseNumberInput('$240,000')).toEqual({ ok: true, value: 240_000 });
    expect(parseNumberInput('1.2 points')).toEqual({ ok: true, value: 1.2 });
    expect(parseNumberInput('−4')).toEqual({ ok: true, value: -4 });
    expect(parseNumberInput(' 180 000 ')).toEqual({ ok: true, value: 180_000 });
    expect(parseNumberInput('.5')).toEqual({ ok: true, value: 0.5 });
  });

  it('treats blank and half-typed values as no value, not an error', () => {
    for (const raw of ['', ' ', '-', '.', '-.']) {
      expect(parseNumberInput(raw)).toEqual({ ok: true, value: null });
    }
  });

  it('rejects text that is not a number', () => {
    expect(parseNumberInput('abc').ok).toBe(false);
    expect(parseNumberInput('1.2.3').ok).toBe(false);
    expect(parseNumberInput('4-').ok).toBe(false);
  });

  it('shows typed values back with a true minus and their cents', () => {
    expect(formatForInput(-4, 'money')).toBe('−$4');
    expect(formatForInput(4.5, 'money')).toBe('$4.5');
    expect(formatForInput(180_000, 'count')).toBe('180,000');
    expect(formatForInput(1.25, 'points')).toBe('1.25');
  });
});

describe('output figures', () => {
  it('use the engine rounding with a true minus', () => {
    expect(money(-103_680)).toBe('−$103,700');
    expect(signedMoney(1_723_680)).toBe('+$1,723,700');
    expect(signedMoney(0)).toBe('$0');
    expect(percent(-940)).toBe('−940%');
  });
});

describe('the worked example', () => {
  const at = (h: number) => calculateInitiative(workedExample('p'), h);

  it('reaches results with every required input', () => {
    expect(at(12).state.kind).toBe('results');
  });

  it('keeps Revenue now as a loss: fee revenue given up', () => {
    const m = at(12).metrics!;
    // 180,000 × 8% × −$27 = −$388,800 a month
    expect(m.buckets.now!.monthly.expected).toBeCloseTo(-388_800);
  });

  it('matches hand-worked 12-month figures at Medium confidence (±50%)', () => {
    const m = at(12).metrics!;
    // Monthly: −388,800 + 370,080 + 97,200 = 78,480
    expect(m.monthlyImpact.expected).toBeCloseTo(78_480);
    expect(m.impact.expected - m.totalCost).toBeCloseTo(701_760);
    expect(m.roiPct!.expected).toBeCloseTo(292.4, 1);
    // Low (worst for the business): −583,200 + 185,040 + 48,600 = −349,560 a month
    expect(m.monthlyImpact.low).toBeCloseTo(-349_560);
    // High: −194,400 + 555,120 + 145,800 = 506,520 a month
    expect(m.monthlyImpact.high).toBeCloseTo(506_520);
  });

  it('fires the pressure note always, and "best case may be optimistic" at every window', () => {
    // A's upside is large even in a short window (ROI High > 500% by 3 months),
    // so both flags show throughout.
    const kinds = (h: number) => at(h).flags.map((f) => f.kind);
    expect(kinds(3)).toEqual(expect.arrayContaining(['pressure_note', 'optimistic']));
    expect(kinds(12)).toContain('optimistic');
  });
});

describe('initiative B, the premium-upgrade prompt', () => {
  const b = () => calculateInitiative(workedExampleB('p'), 12);

  it('reaches results, with Cost saved left unused', () => {
    const r = b();
    expect(r.state.kind).toBe('results');
    expect(r.metrics!.buckets.saved).toBeUndefined();
  });

  it('matches hand-worked 12-month figures: one month to go live, run cost included', () => {
    const m = b().metrics!;
    // 120,000 × 0.3% × $30 + 120,000 × 0.03% × $257 = 10,800 + 9,252
    expect(m.monthlyImpact.expected).toBeCloseTo(20_052);
    expect(m.liveMonths).toBe(11);
    expect(m.totalCost).toBeCloseTo(90_000 + 1_600 * 11);
    // 220,572 − 107,600
    expect(m.impact.expected - m.totalCost).toBeCloseTo(112_972);
    expect(m.roiPct!.expected).toBeCloseTo(104.99, 1);
    // Low confidence: the worst case loses money.
    expect(m.roiPct!.low).toBeLessThan(0);
  });

  it('flags speculative evidence and its pressure patterns', () => {
    const kinds = b().flags.map((f) => f.kind);
    expect(kinds).toEqual(expect.arrayContaining(['pressure_note', 'speculative']));
    expect(b().pressure.label).toBe('pressure');
  });

  it('is stamped after A, so the list keeps A first', () => {
    const [a, bb] = workedPair('p');
    expect(bb.updated_at > a.updated_at).toBe(true);
  });
});

describe('routes', () => {
  it('reads and writes plain #names', () => {
    expect(parseHash('')).toEqual({ screen: 'dashboard' });
    expect(parseHash('#new')).toEqual({ screen: 'new' });
    expect(parseHash('#edit-3f2a-9c')).toEqual({ screen: 'edit', id: '3f2a-9c' });
    expect(parseHash('#settings')).toEqual({ screen: 'dashboard' });
    expect(toHash({ screen: 'edit', id: 'abc-1' })).toBe('#edit-abc-1');
  });
});

describe('the session list', () => {
  const doc = () => {
    const d = createPortfolio();
    const [a, b] = workedPair(d.portfolio.id);
    return { ...d, initiatives: [a, b] };
  };

  it('saving an existing initiative keeps its place', () => {
    const d = doc();
    const edited = { ...d.initiatives[0]!, name: 'Renamed' };
    const next = upsertInitiative(d, edited);
    expect(next.initiatives.map((i) => i.name)).toEqual(['Renamed', d.initiatives[1]!.name]);
  });

  it('undo puts a deleted initiative back where it was', () => {
    const d = doc();
    const first = d.initiatives[0]!;
    const back = restoreInitiative(removeInitiative(d, first.id), first, 0);
    expect(back.initiatives.map((i) => i.id)).toEqual(d.initiatives.map((i) => i.id));
  });
});

describe('colours follow the initiative, not its place', () => {
  const docWith = (n: number) => {
    const d = createPortfolio();
    const list = Array.from({ length: n }, (_, k) => ({ ...workedExample(d.portfolio.id), id: `i${k}` }));
    return { ...d, initiatives: list };
  };

  it('gives the first four their own colours and the rest Other', () => {
    const c = assignColors(docWith(6), {});
    expect([c.i0, c.i1, c.i2, c.i3, c.i4, c.i5]).toEqual([0, 1, 2, 3, OTHER, OTHER]);
  });

  it('keeps survivors’ colours when one is deleted, and hands the freed colour to the next new one', () => {
    const d = docWith(3);
    const first = assignColors(d, {});
    const afterDelete = assignColors({ ...d, initiatives: d.initiatives.filter((i) => i.id !== 'i0') }, first);
    expect(afterDelete).toEqual({ i1: 1, i2: 2 });
    const added = { ...d, initiatives: [...d.initiatives.filter((i) => i.id !== 'i0'), { ...d.initiatives[0]!, id: 'new' }] };
    expect(assignColors(added, afterDelete).new).toBe(0);
  });
});

describe('the compared pair', () => {
  const base = () => {
    const d = createPortfolio();
    const [a, b] = workedPair(d.portfolio.id);
    return {
      doc: { ...d, initiatives: [a, b] },
      exampleIds: [],
      colors: {},
      compare: { a: null, b: null },
      sort: 'added' as const,
      seenWelcome: true,
    };
  };

  it('defaults to the first two, in list order', () => {
    const s = normalize(base());
    expect([s.compare.a, s.compare.b]).toEqual(s.doc.initiatives.map((i) => i.id));
  });

  it('never compares an initiative with itself, and drops a deleted one', () => {
    const s0 = base();
    const [a, b] = s0.doc.initiatives;
    expect(normalize({ ...s0, compare: { a: a!.id, b: a!.id } }).compare).toEqual({ a: a!.id, b: b!.id });
    const gone = normalize({ ...s0, doc: { ...s0.doc, initiatives: [b!] }, compare: { a: a!.id, b: b!.id } });
    expect(gone.compare).toEqual({ a: b!.id, b: null });
  });
});

describe('chart ticks', () => {
  it('land on clean numbers and include zero when the range crosses it', () => {
    const t = niceTicks(-500_000, 3_500_000, 5);
    expect(t).toContain(0);
    expect(t.every((v) => v % 500_000 === 0)).toBe(true);
    expect(t[0]).toBeLessThanOrEqual(-500_000);
    expect(t.at(-1)).toBeGreaterThanOrEqual(3_500_000);
  });
});

describe('the dashboard', () => {
  const twelve = () => {
    const d = createPortfolio();
    d.portfolio.horizon_months = 12 as HorizonMonths;
    const [a, b] = workedPair(d.portfolio.id);
    return { ...d, initiatives: [a, b] };
  };

  it('adds base cases only, matching the hand math at 12 months', () => {
    const p = calculatePortfolio(twelve());
    // A: 941,760 expected, 240,000 cost. B: 220,572 expected, 90,000 + 11 × 1,600 = 107,600 cost.
    expect(p.totals.expectedImpact).toBeCloseTo(1_162_332, 2);
    expect(p.totals.totalCost).toBe(347_600);
    // Weighted: A at medium (0.6) + B at low (0.3).
    expect(p.totals.confidenceWeightedImpact).toBeCloseTo(941_760 * 0.6 + 220_572 * 0.3, 2);
    // (1,162,332 − 347,600) ÷ 347,600.
    expect(p.totals.roiPct).toBeCloseTo(234.39, 1);
    expect(p.notCounted).toEqual([]);
  });

  it('leaves an initiative missing inputs out of the totals', () => {
    const doc = twelve();
    const blank = createInitiative(doc.portfolio.id, 'Half-filled');
    const p = calculatePortfolio({ ...doc, initiatives: [...doc.initiatives, blank] });
    expect(p.notCounted).toEqual([blank.id]);
    expect(p.totals.totalCost).toBe(347_600);
  });

  it('sorts as a lens, keeping rows without figures last', () => {
    const doc = twelve();
    const [a, b] = doc.initiatives;
    const blank = createInitiative(doc.portfolio.id, 'Half-filled');
    // Added B first, so every sort has to move A up to pass.
    const list = [blank, b!, a!];
    const { results } = calculatePortfolio({ ...doc, initiatives: list });
    const order = (key: Parameters<typeof sortInitiatives>[2]) =>
      sortInitiatives(list, results, key).map((i) => i.name);
    expect(order('added')).toEqual([blank.name, b!.name, a!.name]);
    expect(order('net')).toEqual([a!.name, b!.name, blank.name]);
    expect(order('roi')).toEqual([a!.name, b!.name, blank.name]); // 292% vs 105%
    expect(order('spread')).toEqual([a!.name, b!.name, blank.name]); // 4,280 vs 307 pts
    expect(order('priority')).toEqual([a!.name, b!.name, blank.name]); // 2.35 vs 0.61
  });
});

describe('Onboarding goal list (D59)', () => {
  it('flags the later row, not the original, so it is clear which to remove', () => {
    const flagged = laterDuplicates([
      { id: 'a', name: 'Trust' },
      { id: 'b', name: 'trust' },
      { id: 'c', name: 'Growth' },
    ]);
    expect([...flagged]).toEqual(['b']);
  });

  it('ignores capitals and surrounding space, the way the database does', () => {
    const flagged = laterDuplicates([
      { id: 'a', name: '  Trust ' },
      { id: 'b', name: 'TRUST' },
    ]);
    expect([...flagged]).toEqual(['b']);
  });

  it('never flags blank rows, which are simply dropped on save', () => {
    const flagged = laterDuplicates([
      { id: 'a', name: '' },
      { id: 'b', name: '   ' },
      { id: 'c', name: '' },
    ]);
    expect(flagged.size).toBe(0);
  });
});
