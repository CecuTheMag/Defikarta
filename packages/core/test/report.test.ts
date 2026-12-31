import { describe, expect, it } from 'vitest';
import { aedLink, applyReports, isReportKind, reportEscalated, REPORT_KINDS, REPORT_LABEL, SEED_AEDS } from '../src';

describe('fault reports', () => {
  it('marks only the reported device and leaves the input untouched', () => {
    const id = SEED_AEDS[1]!.id;
    const out = applyReports(SEED_AEDS, [{ aedId: id, kind: 'locked', at: '2026-12-31T10:00:00Z' }]);
    expect(out.filter((a) => a.reported).map((a) => a.id)).toEqual([id]);
    expect(SEED_AEDS.some((a) => a.reported)).toBe(false);
    expect(applyReports(SEED_AEDS, undefined)).toBe(SEED_AEDS); // an old cache has no reports
  });

  it('escalates after 72 hours, not before', () => {
    const at = '2026-12-01T00:00:00Z';
    expect(reportEscalated(at, Date.parse('2026-12-03T23:59:00Z'))).toBe(false);
    expect(reportEscalated(at, Date.parse('2026-12-04T00:00:00Z'))).toBe(true);
  });

  it('accepts only known kinds, each with a label', () => {
    for (const k of REPORT_KINDS) expect(REPORT_LABEL[k]).toBeTruthy();
    expect(isReportKind('missing')).toBe(true);
    expect(isReportKind('toString')).toBe(false);
    expect(isReportKind(undefined)).toBe(false);
  });

  it('builds a sticker link that survives ids with special characters', () => {
    const url = new URL(aedLink('https://example.org/', 'osm:node/12'));
    expect(url.pathname).toBe('/');
    expect(url.searchParams.get('aed')).toBe('osm:node/12');
  });
});
