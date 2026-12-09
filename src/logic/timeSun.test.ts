import { describe, expect, it } from 'vitest';
import { formatClock, formatOffset, offsetToHome, tzOffsetMinutes } from './time';
import { sunTimes } from './sun';

describe('Zeitverschiebung zur Schweiz', () => {
  const winter = new Date('2026-12-20T12:00:00Z');
  const summer = new Date('2026-07-15T12:00:00Z');

  it('UTC-Offsets aus der Zeitzone', () => {
    expect(tzOffsetMinutes('Europe/Zurich', winter)).toBe(60);
    expect(tzOffsetMinutes('Europe/Zurich', summer)).toBe(120);
    expect(tzOffsetMinutes('Asia/Kolkata', winter)).toBe(330);
    expect(tzOffsetMinutes('UTC', winter)).toBe(0);
  });

  it('Differenz inkl. Sommerzeit', () => {
    expect(offsetToHome('America/New_York', winter)).toBe(-360);
    expect(offsetToHome('Asia/Kolkata', winter)).toBe(270);
    expect(offsetToHome('Asia/Kolkata', summer)).toBe(210);
    expect(offsetToHome('Europe/London', summer)).toBe(-60);
    expect(offsetToHome('Europe/Berlin', summer)).toBe(0);
    expect(offsetToHome('Australia/Sydney', winter)).toBe(600);
  });

  it('Formatierung', () => {
    expect(formatOffset(0)).toBe('Keine Zeitverschiebung');
    expect(formatOffset(270)).toBe('+4 h 30 min');
    expect(formatOffset(-360)).toBe('−6 h');
  });
});

describe('Sonnenauf- und -untergang', () => {
  const minutesOfDay = (d: Date, tz: string) => {
    const [h, m] = formatClock(d, tz).split(':').map(Number);
    return h * 60 + m;
  };

  it('Zürich, Sommeranfang: ca. 05:30 / 21:25', () => {
    const s = sunTimes('2026-06-21', 47.3769, 8.5417);
    expect(Math.abs(minutesOfDay(s.sunrise!, 'Europe/Zurich') - (5 * 60 + 29))).toBeLessThanOrEqual(4);
    expect(Math.abs(minutesOfDay(s.sunset!, 'Europe/Zurich') - (21 * 60 + 26))).toBeLessThanOrEqual(4);
  });

  it('Zürich, Winteranfang: ca. 08:11 / 16:39 (Tageslänge ~8 h 27 min)', () => {
    const s = sunTimes('2026-12-21', 47.3769, 8.5417);
    expect(Math.abs(minutesOfDay(s.sunrise!, 'Europe/Zurich') - (8 * 60 + 11))).toBeLessThanOrEqual(4);
    expect(Math.abs(minutesOfDay(s.sunset!, 'Europe/Zurich') - (16 * 60 + 39))).toBeLessThanOrEqual(4);
  });

  it('liefert Zeiten am richtigen lokalen Tag (Neuseeland, Hawaii)', () => {
    const nz = sunTimes('2026-12-21', -41.29, 174.78);
    expect(new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(nz.sunrise!)).toBe('2026-12-21');
    const hi = sunTimes('2026-12-21', 21.31, -157.86);
    expect(new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Honolulu' }).format(hi.sunset!)).toBe('2026-12-21');
  });

  it('Polarnacht und Mitternachtssonne (Tromsø)', () => {
    expect(sunTimes('2026-12-21', 69.65, 18.96).polar).toBe('night');
    expect(sunTimes('2026-06-21', 69.65, 18.96).polar).toBe('day');
  });
});
