import type { Aed } from './types';

/**
 * Fault reports for a defibrillator (docs/QUESTIONS.md §3).
 * Rule: a device somebody doubts is never offered to a volunteer runner until a person has checked it. It stays on the
 * map with a warning, because in a real emergency a doubtful device next door still beats no information.
 */
export const REPORT_KINDS = ['missing', 'locked', 'alarm', 'pads', 'used', 'other'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const REPORT_LABEL: Record<ReportKind, string> = {
  missing: 'Липсва',
  locked: 'Заключен е',
  alarm: 'Червен индикатор или пиука',
  pads: 'Изтекли електроди',
  used: 'Използван е',
  other: 'Друго',
};

/** What the public may see about an open report: no comment and no reporter. */
export interface PublicReport {
  aedId: string;
  kind: ReportKind;
  /** ISO time of the first open report. */
  at: string;
}

/** The owner has this long to check before the verifier has to step in. */
export const REPORT_ESCALATE_HOURS = 72;

export const isReportKind = (v: unknown): v is ReportKind => (REPORT_KINDS as readonly unknown[]).includes(v);

export function reportEscalated(at: string, now = Date.now()): boolean {
  return now - Date.parse(at) >= REPORT_ESCALATE_HOURS * 3_600_000;
}

/** Marks the devices that have an open report. Works for OSM records too, which the server does not store. */
export function applyReports<T extends Aed>(aeds: T[], reports: PublicReport[] | undefined): T[] {
  if (!reports?.length) return aeds;
  const by = new Map(reports.map((r) => [r.aedId, r.kind]));
  return aeds.map((a) => (by.has(a.id) ? { ...a, reported: by.get(a.id) } : a));
}

/** Web address on a device's QR sticker: opens the app on exactly this device. */
export const aedLink = (origin: string, aedId: string) => `${origin.replace(/\/+$/, '')}/?aed=${encodeURIComponent(aedId)}`;
