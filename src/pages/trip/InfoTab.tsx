import { ArrowDownUp, Clock, CloudOff, Coins, Droplets, Loader2, MapPin, Plug, RefreshCw, Snowflake, Sun, Sunrise, Sunset } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Category, Trip, TripItem } from '../../db/types';
import type { useRate, useWeather } from '../../hooks/useSync';
import { currencyName, formatInput, formatMoney, formatRate, fromChf, HOME_CURRENCY, parseAmount, toChf } from '../../logic/currency';
import { formatDate, formatShortDate, formatTimestamp, tripDays } from '../../logic/dates';
import { flagEmoji } from '../../logic/flag';
import { adapterAdvice } from '../../logic/plugs';
import { sunTimes } from '../../logic/sun';
import { formatClock, formatOffset, middayUTC, offsetToHome } from '../../logic/time';
import type { WeatherDay } from '../../logic/weather';
import { Button } from '../../ui/Button';
import { Card, EmptyState, SectionTitle } from '../../ui/Controls';
import { cn } from '../../ui/cn';
import { TripSuggestions } from './TripSuggestions';

type WeatherSync = ReturnType<typeof useWeather>;
type RateSync = ReturnType<typeof useRate>;

export function InfoTab({
  trip,
  items,
  categories,
  weather,
  rate,
  onEditTrip,
}: {
  trip: Trip;
  items: TripItem[];
  categories: Category[];
  weather: WeatherSync;
  rate: RateSync;
  onEditTrip: () => void;
}) {
  const place = trip.destination;
  if (!place) {
    return (
      <EmptyState icon={<MapPin size={44} />} title="Kein Reiseziel">
        <p>Mit einem Reiseziel siehst du Wetter, Steckdosen, Währung und Zeitverschiebung.</p>
        <Button variant="primary" className="mt-4" onClick={onEditTrip}>
          Reiseziel festlegen
        </Button>
      </EmptyState>
    );
  }
  const days = weather.entry?.data.days;

  return (
    <div className="px-4">
      <Card className="mt-3 flex items-center gap-3 p-4">
        <span className="text-3xl">{flagEmoji(place.countryCode)}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg font-semibold">{place.name}</div>
          <div className="truncate text-sm text-muted">{[place.admin1, place.country].filter(Boolean).join(', ')}</div>
        </div>
      </Card>

      <TripSuggestions trip={trip} items={items} categories={categories} weatherDays={days} />

      <WeatherSection trip={trip} weather={weather} />
      <PlugSection countryCode={place.countryCode} country={place.country} />
      <CurrencySection rate={rate} />
      <TimeSection trip={trip} days={days} />
    </div>
  );
}

function Stand({ fetchedAt, loading, onRefresh, online }: { fetchedAt?: number; loading: boolean; onRefresh: () => void; online: boolean }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      {fetchedAt ? <span>Stand: {formatTimestamp(fetchedAt)}</span> : null}
      {!online && (
        <span className="flex items-center gap-1">
          <CloudOff size={12} /> offline
        </span>
      )}
      {online && (
        <button type="button" aria-label="Neu laden" onClick={onRefresh} disabled={loading} className="-my-2 flex h-9 w-9 items-center justify-center rounded-lg active:bg-surface-2">
          {loading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
        </button>
      )}
    </div>
  );
}

function WeatherSection({ trip, weather }: { trip: Trip; weather: WeatherSync }) {
  const win = weather.window;
  const entry = weather.entry;
  const days = entry?.data.days ?? [];
  return (
    <>
      <SectionTitle right={win?.status === 'ok' && <Stand fetchedAt={entry?.fetchedAt} loading={weather.loading} onRefresh={weather.refresh} online={weather.online} />}>Wetter</SectionTitle>
      <Card className="overflow-hidden">
        {win?.status === 'later' && (
          <p className="p-4 text-sm">
            Wetter verfügbar ab <strong>{formatDate(win.availableFrom)}</strong>. Die Vorhersage reicht nur ca. 16 Tage voraus – sie wird automatisch geladen, sobald du die Reise dann öffnest.
          </p>
        )}
        {win?.status === 'past' && days.length === 0 && <p className="p-4 text-sm text-muted">Die Reise ist vorbei.</p>}
        {win?.status === 'ok' && days.length === 0 && (
          <p className="p-4 text-sm text-muted">
            {weather.loading ? 'Wetter wird geladen …' : weather.error ? weather.error : !weather.online ? 'Offline – das Wetter wird geladen, sobald du online bist.' : 'Noch keine Wetterdaten.'}
          </p>
        )}
        {days.length > 0 && (
          <ul>
            {days.map((d) => (
              <WeatherRow key={d.date} d={d} />
            ))}
          </ul>
        )}
        {win?.status === 'ok' && win.partial && win.restFrom && (
          <p className="border-t border-line/60 px-4 py-3 text-xs text-muted">Weitere Reisetage ab {formatDate(win.restFrom)}.</p>
        )}
        {weather.error && days.length > 0 && <p className="border-t border-line/60 px-4 py-2 text-xs text-danger">{weather.error} – angezeigt wird der letzte Stand.</p>}
      </Card>
      {trip.destination && (
        <p className="px-1 pt-1.5 text-[11px] text-muted">
          Quelle: <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
        </p>
      )}
    </>
  );
}

function WeatherRow({ d }: { d: WeatherDay }) {
  const t = (v: number | null) => (v === null ? '–' : `${Math.round(v)}°`);
  const snow = (d.snowfallCm ?? 0) > 0 || (d.snowDepthCm ?? 0) > 0;
  return (
    <li className="border-b border-line/60 px-4 py-2.5 last:border-0">
      <div className="flex items-center gap-3">
        <span className="w-20 shrink-0 text-sm font-medium">{formatShortDate(d.date)}</span>
        <span className="w-20 shrink-0 tabular-nums">
          <span className="text-info">{t(d.tMin)}</span> <span className="text-muted">/</span> <span className="font-semibold">{t(d.tMax)}</span>
        </span>
        <span className={cn('flex w-14 shrink-0 items-center gap-1 text-sm tabular-nums', (d.precipProbability ?? 0) >= 50 ? 'text-info' : 'text-muted')}>
          <Droplets size={14} />
          {d.precipProbability ?? '–'}%
        </span>
        <span className={cn('flex items-center gap-1 text-sm tabular-nums', (d.uvMax ?? 0) >= 6 ? 'text-warn' : 'text-muted')}>
          <Sun size={14} />
          UV {d.uvMax === null ? '–' : Math.round(d.uvMax)}
        </span>
      </div>
      {snow && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-[5.75rem] text-xs whitespace-nowrap text-muted">
          <Snowflake size={13} className="text-info" />
          {(d.snowfallCm ?? 0) > 0 && <span>Neuschnee {d.snowfallCm!.toFixed(1)} cm</span>}
          {(d.snowDepthCm ?? 0) > 0 && <span>Schneehöhe {d.snowDepthCm} cm</span>}
        </div>
      )}
    </li>
  );
}

function PlugSection({ countryCode, country }: { countryCode: string; country: string }) {
  const advice = adapterAdvice(countryCode);
  return (
    <>
      <SectionTitle>Steckdosen</SectionTitle>
      <Card className="space-y-3 p-4">
        {!advice.known ? (
          <p className="text-sm text-muted">Für {country} sind keine Steckertypen hinterlegt.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Plug size={18} className="text-muted" />
              {advice.types.map((t) => (
                <span key={t} className={cn('rounded-lg px-2.5 py-1 text-sm font-semibold', t === 'J' ? 'bg-accent/15 text-accent' : 'bg-surface-2')}>
                  Typ {t}
                </span>
              ))}
            </div>
            {advice.needsAdapter ? (
              <p className="text-sm">
                Schweizer Stecker (Typ J) passen hier nicht – nimm einen <strong>{advice.adapterName}</strong> mit.
              </p>
            ) : (
              <p className="text-sm">Schweizer Stecker (Typ J) passen – kein Adapter nötig.</p>
            )}
            <p className="text-xs text-muted">
              {advice.euroPlugFits
                ? 'Geräte mit Euro-Stecker (Typ C, flach und zweipolig, z. B. viele Ladegeräte) passen hier trotzdem ohne Adapter.'
                : 'Auch Geräte mit Euro-Stecker (Typ C) brauchen hier einen Adapter.'}
            </p>
          </>
        )}
      </Card>
    </>
  );
}

function CurrencySection({ rate }: { rate: RateSync }) {
  const cur = rate.currency;
  const data = rate.entry?.data ?? null;
  const [chf, setChf] = useState('100');
  const [foreign, setForeign] = useState('');
  const [lastEdited, setLastEdited] = useState<'chf' | 'foreign'>('chf');

  useEffect(() => {
    if (!data) return;
    if (lastEdited === 'chf') {
      const n = parseAmount(chf);
      setForeign(n === null ? '' : formatInput(fromChf(n, data.rate)));
    } else {
      const n = parseAmount(foreign);
      setChf(n === null ? '' : formatInput(toChf(n, data.rate)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.rate]);

  if (!cur) return null;
  return (
    <>
      <SectionTitle right={rate.supported && <Stand fetchedAt={rate.entry?.fetchedAt} loading={rate.loading} onRefresh={rate.refresh} online={rate.online} />}>Währung</SectionTitle>
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Coins size={18} className="text-muted" />
          <span className="font-semibold">{currencyName(cur)}</span>
          <span className="text-sm text-muted">({cur})</span>
        </div>
        {cur === HOME_CURRENCY && <p className="text-sm text-muted">Gleiche Währung wie zu Hause.</p>}
        {cur !== HOME_CURRENCY && !rate.supported && <p className="text-sm text-muted">Für diese Währung gibt es keinen EZB-Referenzkurs.</p>}
        {rate.supported && !data && (
          <p className="text-sm text-muted">{rate.loading ? 'Kurs wird geladen …' : rate.error ? rate.error : !rate.online ? 'Offline – der Kurs wird geladen, sobald du online bist.' : 'Kein Kurs verfügbar.'}</p>
        )}
        {rate.supported && data && (
          <>
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <AmountInput
                label={HOME_CURRENCY}
                value={chf}
                onChange={(v) => {
                  setChf(v);
                  setLastEdited('chf');
                  const n = parseAmount(v);
                  setForeign(n === null ? '' : formatInput(fromChf(n, data.rate)));
                }}
              />
              <ArrowDownUp size={18} className="mb-3.5 rotate-90 text-muted" />
              <AmountInput
                label={cur}
                value={foreign}
                onChange={(v) => {
                  setForeign(v);
                  setLastEdited('foreign');
                  const n = parseAmount(v);
                  setChf(n === null ? '' : formatInput(toChf(n, data.rate)));
                }}
              />
            </div>
            <p className="text-xs text-muted">
              1 CHF = {formatRate(data.rate)} {cur} · 1 {cur} = {formatMoney(1 / data.rate, HOME_CURRENCY)}
              <br />
              EZB-Referenzkurs vom {data.date ? formatDate(data.date) : '–'} via{' '}
              <a className="underline" href="https://frankfurter.dev/" target="_blank" rel="noreferrer">
                Frankfurter
              </a>
            </p>
          </>
        )}
      </Card>
    </>
  );
}

function AmountInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border border-line bg-surface-2 px-3 text-right text-lg font-semibold tabular-nums focus:border-accent focus:outline-none"
      />
    </label>
  );
}

function TimeSection({ trip, days }: { trip: Trip; days?: WeatherDay[] }) {
  const place = trip.destination!;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const offsetNow = offsetToHome(place.timezone, now);
  const offsetTrip = offsetToHome(place.timezone, middayUTC(trip.startDate));
  const api = useMemo(() => new Map((days ?? []).map((d) => [d.date, d])), [days]);
  const rows = tripDays(trip.startDate, trip.endDate).map((date) => {
    const w = api.get(date);
    if (w?.sunrise && w.sunset) return { date, rise: w.sunrise, set: w.sunset };
    const s = sunTimes(date, place.latitude, place.longitude);
    if (s.polar) return { date, rise: s.polar === 'day' ? 'Polartag' : 'Polarnacht', set: '' };
    return { date, rise: s.sunrise ? formatClock(s.sunrise, place.timezone) : '–', set: s.sunset ? formatClock(s.sunset, place.timezone) : '–' };
  });

  return (
    <>
      <SectionTitle>Zeit</SectionTitle>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 p-4">
          <Clock size={18} className="text-muted" />
          <div className="flex-1">
            <div className="font-semibold">{formatOffset(offsetTrip)}</div>
            <div className="text-xs text-muted">
              gegenüber der Schweiz{offsetNow !== offsetTrip ? ` während der Reise (heute: ${formatOffset(offsetNow)})` : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold tabular-nums">{formatClock(now, place.timezone)}</div>
            <div className="text-xs text-muted">Ortszeit</div>
          </div>
        </div>
        <ul className="border-t border-line/60">
          {rows.map((r) => (
            <li key={r.date} className="flex items-center gap-3 border-b border-line/60 px-4 py-2 text-sm last:border-0">
              <span className="w-20 shrink-0 font-medium">{formatShortDate(r.date)}</span>
              {r.set ? (
                <>
                  <span className="flex w-20 items-center gap-1.5 tabular-nums">
                    <Sunrise size={15} className="text-warn" />
                    {r.rise}
                  </span>
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Sunset size={15} className="text-muted" />
                    {r.set}
                  </span>
                </>
              ) : (
                <span className="text-muted">{r.rise}</span>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <p className="px-1 pt-1.5 text-[11px] text-muted">Sonnenzeiten in Ortszeit ({place.timezone}).</p>
    </>
  );
}
