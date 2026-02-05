import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, CareerSummary, FixturesResponse } from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faGaugeHigh } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const CalendarPage = () => {
  const [fixtures, setFixtures] = useState<FixturesResponse['fixtures']>([]);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'played'>('all');
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const res = await api.get<FixturesResponse>('/fixtures');
      console.log('[Calendar] Fixtures from backend:', {
        count: res.data.fixtures?.length ?? 0,
        fixtures: res.data.fixtures,
        raw: res.data
      });
      setFixtures(res.data.fixtures);
    };
    load().catch(console.error);
  }, []);

  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out'
      });
    }
    if (tableRef.current) {
      gsap.from(tableRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [fixtures.length]);

  const upcoming = useMemo(
    () => fixtures.filter((f) => f.status === 'upcoming'),
    [fixtures]
  );
  const played = useMemo(
    () => fixtures.filter((f) => f.status !== 'upcoming'),
    [fixtures]
  );

  const congestedWeeks = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of fixtures) {
      const d = new Date(f.date);
      if (Number.isNaN(d.getTime())) continue;
      const year = d.getFullYear();
      const oneJan = new Date(d.getFullYear(), 0, 1);
      const dayOfYear =
        (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) -
          Date.UTC(oneJan.getFullYear(), oneJan.getMonth(), oneJan.getDate())) /
        (24 * 60 * 60 * 1000);
      const week = Math.floor(dayOfYear / 7) + 1;
      const key = `${year}-W${week}`;
      counts[key] = (counts[key] || 0) + 1;
    }
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return entries.slice(0, 2);
  }, [fixtures]);

  const decoratedFixtures = useMemo(() => {
    return fixtures.map((f) => {
      const d = new Date(f.date);
      const now = new Date();
      let daysDiff: number | null = null;
      if (!Number.isNaN(d.getTime())) {
        daysDiff = Math.round(
          (d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
      }
      return { ...f, daysDiff };
    });
  }, [fixtures]);

  const visibleFixtures = useMemo(() => {
    const base =
      filter === 'upcoming' ? upcoming : filter === 'played' ? played : decoratedFixtures;
    if (filter === 'all') return decoratedFixtures;
    // map base back to decorated with daysDiff
    const byId = new Map(decoratedFixtures.map((f) => [f.matchId, f]));
    return base.map((f) => byId.get(f.matchId) || f);
  }, [filter, decoratedFixtures, upcoming, played]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock calendar data.</div>
      </div>
    );
  }

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            Fixture schedule
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faCalendarDays} className="text-emerald-400" />
            Calendar
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {fixtures.length} fixtures · {upcoming.length} upcoming · {played.length} played
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faGaugeHigh} className="text-amber-300" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Most congested weeks
              </span>
              <span className="text-[0.7rem] text-slate-300">
                {congestedWeeks.length === 0
                  ? 'Schedule is light'
                  : congestedWeeks
                      .map(([w, c]) => `${w} (${c} games)`)
                      .join(' · ')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div ref={tableRef} className="card">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-slate-200">Fixture list</h2>
          <div className="flex gap-1 text-xs">
            <button
              className={`px-2 py-0.5 rounded-full border ${
                filter === 'all'
                  ? 'bg-slate-700 border-slate-500 text-slate-50'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`px-2 py-0.5 rounded-full border ${
                filter === 'upcoming'
                  ? 'bg-emerald-600 border-emerald-400 text-slate-950'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              onClick={() => setFilter('upcoming')}
            >
              Upcoming
            </button>
            <button
              className={`px-2 py-0.5 rounded-full border ${
                filter === 'played'
                  ? 'bg-slate-600 border-slate-400 text-slate-50'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              onClick={() => setFilter('played')}
            >
              Played
            </button>
          </div>
        </div>
        <table className="table text-sm">
          <thead>
            <tr>
              <th>Date</th>
              <th>Competition</th>
              <th>Home</th>
              <th>Away</th>
              <th>Status</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {visibleFixtures.map((f) => (
              <tr
                key={f.matchId}
                className={
                  f.status === 'upcoming'
                    ? 'bg-emerald-500/5'
                    : f.status === 'in_progress'
                    ? 'bg-sky-500/5'
                    : ''
                }
              >
                <td>{f.date}</td>
                <td>{f.competition}</td>
                <td>{f.homeTeam}</td>
                <td>{f.awayTeam}</td>
                <td>
                  {f.status === 'upcoming' ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/80 text-slate-950">
                      Upcoming
                    </span>
                  ) : f.status === 'in_progress' ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/80 text-slate-950">
                      Live
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700/80 text-slate-100">
                      {f.status}
                    </span>
                  )}
                </td>
                <td className="text-[0.7rem] text-slate-400">
                  {f.daysDiff == null
                    ? '-'
                    : f.daysDiff === 0
                    ? 'Today'
                    : f.daysDiff > 0
                    ? `In ${f.daysDiff} days`
                    : `${Math.abs(f.daysDiff)} days ago`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

