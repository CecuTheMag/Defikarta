import { describe, expect, it } from 'vitest';
import { BEFORE_CPR, DURING_CPR_TIPS, LEARN_REELS, LEARN_SOURCE, openLabel, SEED_AEDS } from '../src';

describe('CPR protocol order (ERC 2025, as reviewed by „Първите три минути“ and БЧК)', () => {
  it('checks the scene, then response and breathing, then sends for a defibrillator, then compresses', () => {
    const titles = BEFORE_CPR.map((s) => s.title);
    expect(titles[0]).toMatch(/Безопасно/);
    expect(titles[1]).toMatch(/Реагира/);
    expect(titles[2]).toMatch(/дефибрилатор/);
    expect(titles[3]).toMatch(/масаж/);
  });
  it('puts the person on the ground and keeps the hands on the chest', () => {
    const last = BEFORE_CPR.at(-1)!;
    expect(last.body).toMatch(/Положи го по гръб/);
    expect(last.body).toMatch(/не ги отлепяй/);
    expect(DURING_CPR_TIPS.join(' ')).toMatch(/не ги отлепяй/);
  });
  it('does not use the retired wording', () => {
    const all = [...BEFORE_CPR.flatMap((s) => [s.title, s.body, s.say]), ...DURING_CPR_TIPS].join(' ');
    expect(all).not.toMatch(/Легни/);
  });
  it('cites ERC 2025 and keeps the three-step reel as four steps', () => {
    expect(LEARN_SOURCE).toMatch(/2025/);
    const three = LEARN_REELS.find((r) => r.id === 'three');
    expect(three?.kind).toBe('story');
    if (three?.kind === 'story') expect(three.beats).toHaveLength(4);
  });
});

describe('opening label for school devices', () => {
  it('says „Достъпен само в учебно време“ when hours are unknown and the device is in a school', () => {
    expect(openLabel('unknown', { schoolHours: true })).toBe('Достъпен само в учебно време');
  });
  it('still says unknown for other devices and never turns a school into „open“', () => {
    expect(openLabel('unknown')).toBe('Часове неизвестни');
    expect(openLabel('closed', { schoolHours: true })).toBe('Затворено сега');
  });
  it('flags the three school devices in the seed', () => {
    expect(SEED_AEDS.filter((a) => a.schoolHours)).toHaveLength(3);
  });
});
