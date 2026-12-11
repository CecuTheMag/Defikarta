import * as Speech from 'expo-speech';

/**
 * Spoken guidance. The foundation „Първите три минути“ found the default voice robotic and a cause of lost trust,
 * so we look for the best installed Bulgarian voice (enhanced / premium quality first) and speak a little slower
 * than the default. If no better voice is installed the system voice is used as before.
 */
let best: Promise<string | undefined> | undefined;

function pickVoice(): Promise<string | undefined> {
  best ??= Speech.getAvailableVoicesAsync()
    .then((voices) => {
      const bg = voices.filter((v) => v.language?.toLowerCase().startsWith('bg'));
      const rank = (v: Speech.Voice) => (v.quality === Speech.VoiceQuality.Enhanced ? 1 : 0);
      return bg.sort((a, b) => rank(b) - rank(a))[0]?.identifier;
    })
    .catch(() => undefined);
  return best;
}

export function say(text: string, rate = 0.95): void {
  pickVoice().then((voice) => Speech.speak(text, { language: 'bg-BG', rate, ...(voice ? { voice } : {}) }));
}
