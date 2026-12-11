/**
 * Hands-only CPR for untrained bystanders, following the ERC 2025 guidelines
 * (100-120 compressions/min, 5-6 cm deep). Order of actions (reviewed by the
 * „Първите три минути“ foundation, 24.11.2026): check response -> 112 on speaker ->
 * check breathing while it connects -> send someone for a defibrillator -> compressions.
 * Texts were also reviewed by the lecturers of БЧК Стара Загора (19.11.2026).
 * MUST be confirmed in writing by a certified instructor before public release.
 */
export const CPR_BPM = 110;
export const BEAT_INTERVAL_MS = Math.round(60_000 / CPR_BPM);

export const EMERGENCY_NUMBER = '112';

export interface CprStep {
  title: string;
  body: string;
  /** Spoken version (shorter, no symbols). */
  say: string;
}

export const BEFORE_CPR: CprStep[] = [
  {
    title: 'Безопасно ли е?',
    body: 'Огледай се за ток, трафик, огън. Не ставай втора жертва.',
    say: 'Огледай се. Безопасно ли е да приближиш?',
  },
  {
    title: 'Реагира ли? Диша ли нормално?',
    body: 'Разтърси го за раменете и попитай силно „Добре ли сте?“. Не реагира? Гледай гърдите до 10 секунди: трябва да видиш поне 2 нормални вдишвания. По-рядко дишане или хъркане НЕ е нормално.',
    say: 'Разтърси го за раменете и попитай силно, добре ли сте. Ако не реагира, гледай гърдите до десет секунди. Трябва да видиш поне две нормални вдишвания. Хъркането не е нормално дишане.',
  },
  {
    title: 'Прати някого за дефибрилатор',
    body: 'Посочи човек и кажи: „Донеси дефибрилатор!“ Най-близкият е показан по-долу. Сам ли си? Не оставяй човека, започни сърдечния масаж.',
    say: 'Прати някого за дефибрилатор. Посочи човек и му кажи да донесе. Ако си сам, не оставяй човека. Започни сърдечния масаж.',
  },
  {
    title: 'Не диша нормално → започни сърдечен масаж',
    body: 'Положи го по гръб на твърда повърхност, на земята. Основата на дланта е в центъра на гърдите, другата ръка отгоре, ръцете изпънати. Не мести ръцете и не ги отлепяй от гръдния кош по време на масажа.',
    say: 'Положи го по гръб на земята. Сложи основата на дланта в центъра на гърдите. Другата ръка отгоре. Ръцете изпънати. Не мести ръцете и не ги отлепяй от гърдите.',
  },
];

export const DURING_CPR_TIPS = [
  'Натискай 5–6 см надолу, в ритъма на сигнала.',
  'Не мести ръцете и не ги отлепяй от гръдния кош.',
  'Пускай гърдите да се изправят напълно между натисканията.',
  'Не спирай, докато не дойде помощ или дефибрилатор.',
  'Ако има друг човек — сменяйте се на всеки 2 минути.',
  'Пристигна ли дефибрилатор: включи го и прави каквото казва.',
];

/** Spoken every N compressions to keep the rescuer going. */
export const CUE_EVERY = 30;
export const CUES = ['Продължавай. Силно и бързо.', 'Не спирай.', 'Пусни гърдите да се изправят.', 'Помощта идва. Продължавай.'];

export function cueFor(compressions: number): string | null {
  if (compressions === 0 || compressions % CUE_EVERY !== 0) return null;
  return CUES[(compressions / CUE_EVERY - 1) % CUES.length];
}
