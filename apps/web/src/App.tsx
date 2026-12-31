import { EMERGENCY_NUMBER, STARA_ZAGORA_CENTER } from '@defikarta/core';
import { useState } from 'react';
import type { Config } from './api';
import { AedCard } from './AedCard';
import { Cpr } from './Cpr';
import { MapView } from './MapView';
import { AlertPeople } from './screens/AlertPeople';
import { useAeds, useGeolocation } from './useAeds';

type View = 'map' | 'call' | 'cpr';

export function App({ config }: { config: Config | null }) {
  const [view, setView] = useState<View>('map');
  const { coords, status } = useGeolocation();
  const { ranked, offline } = useAeds(coords);
  const nearest = coords ? ranked[0] : undefined;

  return (
    <div className="app">
      <header className={view === 'map' ? 'top' : 'top top-red'}>
        {view !== 'map' && (
          <button className="back" onClick={() => setView('map')} aria-label="Назад">
            ←
          </button>
        )}
        <span className="brand">ДефиКарта</span>
        <span className="tag">Стара Загора</span>
      </header>

      {view === 'map' && (
        <main className="map-view">
          <MapView aeds={ranked} coords={coords} />
          {(offline || status === 'denied') && (
            <div className="banner">
              {status === 'denied' ? 'Няма достъп до местоположение — показваме всички дефибрилатори.' : 'Няма връзка — показваме запазените данни.'}
            </div>
          )}
          <div className="sheet">
            <button className="sos" onClick={() => setView('call')}>
              Човек в безсъзнание
              <small>112 · сърдечен масаж · дефибрилатор</small>
            </button>
            {nearest && <AedCard aed={nearest} from={coords} canReport />}
            <p className="count-line">
              {ranked.length} известни дефибрилатора в града. Знаеш ли за още? <a href="#/add">Добави дефибрилатор</a>.
            </p>
          </div>
        </main>
      )}

      {view === 'call' && (
        <main className="page">
          <p className="step">Стъпка 1 от 2</p>
          <h1>Обади се на 112</h1>
          <p className="lead">Първо провери: разтърси го за раменете и попитай силно „Добре ли сте?“. Не реагира? Набери 112 и включи високоговорителя.</p>
          <p className="lead">Докато се свърже, гледай гърдите до 10 секунди: трябва да видиш поне 2 нормални вдишвания. После кажи на диспечера: „Човек е в безсъзнание и не диша нормално“, и адреса. Не затваряй.</p>
          <a className="call" href={`tel:${EMERGENCY_NUMBER}`}>
            📞 {EMERGENCY_NUMBER}
          </a>
          <button className="next" onClick={() => setView('cpr')}>
            Обадих се → към сърдечния масаж
          </button>
          <p className="small">Ако друг човек вече звъни на 112, продължи направо към сърдечния масаж.</p>
        </main>
      )}

      {view === 'cpr' && (
        <main className="page">
          <p className="step">Стъпка 2 от 2</p>
          <Cpr />
          {config?.flags.public_alerts && <AlertPeople coords={coords} demoCenter={config.region.center ?? STARA_ZAGORA_CENTER} called112 /* step 2 is only reached through „Обадих се“ */ />}
          {nearest && (
            <section>
              <h2 className="aed-title">Прати някого за този дефибрилатор:</h2>
              <AedCard aed={nearest} from={coords} />
            </section>
          )}
        </main>
      )}
    </div>
  );
}
