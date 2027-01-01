import { REPORT_KINDS, REPORT_LABEL, type ReportKind } from '@defikarta/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Banner, Button, Chip, DrillTag, ErrorText, Field, Row, Screen, T } from '@/components/ui';
import { useAedState } from '@/lib/AedContext';
import { api, deviceId } from '@/lib/api';

/** „Сигнализирай проблем“: one tap on what is wrong, no login (docs/QUESTIONS.md §3). */
export default function Report() {
  const { aed: id } = useLocalSearchParams<{ aed?: string }>();
  const { ranked, addReport } = useAedState();
  const aed = ranked.find((a) => a.id === id);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [err, setErr] = useState<string | null>(null);
  const home = () => router.replace('/');

  if (!aed)
    return (
      <Screen title="Сигнал за проблем">
        <T>Не намираме този дефибрилатор. Избери го от картата.</T>
        <Button title="Към картата" onPress={home} />
      </Screen>
    );

  const send = async () => {
    if (!kind) return;
    setState('sending');
    setErr(null);
    try {
      await api('/api/rpc/report_aed', { aedId: aed.id, name: aed.name, kind, note, deviceId: deviceId() });
      addReport({ aedId: aed.id, kind, at: new Date().toISOString() });
      setState('sent');
    } catch (e) {
      setErr((e as Error).message);
      setState('idle');
    }
  };

  if (state === 'sent')
    return (
      <Screen title="Сигнал за проблем" right={<DrillTag />}>
        <Banner kind="ok">Благодарим! Сигналът е приет.</Banner>
        <T>„{aed.name}“ вече е отбелязан като непотвърден и не се предлага на доброволци, докато човек не го провери.</T>
        <Button title="Към картата" onPress={home} />
      </Screen>
    );

  return (
    <Screen title="Сигнал за проблем" right={<DrillTag />}>
      <T v="title">{aed.name}</T>
      <T v="bodyStrong">Какво не е наред?</T>
      <Row>
        {REPORT_KINDS.map((k) => (
          <Chip key={k} label={REPORT_LABEL[k]} on={kind === k} onPress={() => setKind(k)} />
        ))}
      </Row>
      <Field label="Подробности (по желание)" value={note} onChange={setNote} placeholder="напр. шкафът е празен" hint="Вижда ги само проверяващият. Не пиши лични данни." />
      <ErrorText>{err}</ErrorText>
      <Button size="lg" title={state === 'sending' ? 'Изпращаме…' : 'Изпрати сигнала'} disabled={!kind || state === 'sending'} onPress={send} />
      <T v="caption">Ако човек е в безсъзнание сега, не попълвай това. Обади се на 112.</T>
    </Screen>
  );
}
