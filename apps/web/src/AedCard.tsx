import { formatDistance, openLabel, osmWalkingUrl, REPORT_KINDS, REPORT_LABEL, type LatLon, type RankedAed, type ReportKind } from '@defikarta/core';
import { useState } from 'react';
import { api, deviceId } from './api';

/** `canReport` is off in the emergency flow: there the only question is where the device is. */
export function AedCard({ aed, from, canReport }: { aed: RankedAed; from: LatLon | null; canReport?: boolean }) {
  return (
    <article className="card">
      <div className="card-row">
        <h3>{aed.name}</h3>
        {Number.isFinite(aed.distanceM) && (
          <span className="dist">
            {formatDistance(aed.distanceM)} · ~{aed.walkMin} мин
          </span>
        )}
      </div>
      <span className={`badge badge-${aed.open}`}>{openLabel(aed.open, aed)}</span>
      {aed.source === 'demo' && <span className="badge badge-demo">ДЕМО данни</span>}
      {aed.maintenance === 'tracked' && <span className="badge badge-tracked">✓ поддръжката се следи</span>}
      {aed.maintenance === 'overdue' && <span className="badge badge-overdue">⚠ поддръжката е просрочена</span>}
      {aed.reported && <span className="badge badge-overdue">⚠ непотвърден: {REPORT_LABEL[aed.reported].toLowerCase()}</span>}
      {aed.locationHint && <p className="hint">📍 {aed.locationHint}</p>}
      {aed.note && <p className="note">{aed.note}</p>}
      <a className="route" href={osmWalkingUrl(from, aed)} target="_blank" rel="noreferrer">
        Маршрут пеша →
      </a>
      {canReport && <ReportForm key={aed.id} aed={aed} />}
    </article>
  );
}

/** „Сигнализирай проблем“: one tap on what is wrong, no login (docs/QUESTIONS.md §3). */
function ReportForm({ aed }: { aed: RankedAed }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const send = async (kind: ReportKind) => {
    setMsg(null);
    try {
      await api('/api/rpc/report_aed', { aedId: aed.id, name: aed.name, kind, deviceId: deviceId() });
      setSent(true);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  if (sent) return <p className="note" role="status">Благодарим! Уредът не се предлага на доброволци, докато човек не го провери.</p>;
  return (
    <details>
      <summary>Сигнализирай проблем</summary>
      <div className="row">
        {REPORT_KINDS.map((k) => (
          <button key={k} className="ghost" onClick={() => send(k)}>{REPORT_LABEL[k]}</button>
        ))}
      </div>
      {msg && <p className="note" role="alert">{msg}</p>}
    </details>
  );
}
