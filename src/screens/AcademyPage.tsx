import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  AcademyOverviewResponse,
  YouthPlayerSummary,
  YouthSquadResponse,
  AcademyIntakeHistoryResponse
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartBar, faSchool, faGaugeHigh, faSeedling } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const AcademyPage = () => {
  const [overview, setOverview] = useState<AcademyOverviewResponse | null>(null);
  const [youth, setYouth] = useState<YouthPlayerSummary[]>([]);
  const [history, setHistory] = useState<AcademyIntakeHistoryResponse | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const [oRes, yRes, hRes] = await Promise.all([
        api.get<AcademyOverviewResponse>('/academy/overview'),
        api.get<YouthSquadResponse>('/academy/youth-squad'),
        api.get<AcademyIntakeHistoryResponse>('/academy/intake-history')
      ]);
      setOverview(oRes.data);
      setYouth(yRes.data.youthPlayers);
      setHistory(hRes.data);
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
    if (historyRef.current) {
      gsap.from(historyRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [overview, history, youth.length]);

  const starProspects = useMemo(
    () =>
      [...youth]
        .sort((a, b) => (b.potential ?? 0) - (a.potential ?? 0))
        .slice(0, 3),
    [youth]
  );

  const successTrend = useMemo(() => {
    if (!history || !history.entries.length) return [];
    const entries = [...history.entries].slice().reverse(); // oldest -> newest
    const n = entries.length;
    const maxRate = Math.max(...entries.map((e) => e.successRate));
    const minRate = Math.min(...entries.map((e) => e.successRate));
    const span = maxRate - minRate || 0.0001;
    return entries.map((e, idx) => {
      const x = n === 1 ? 60 : (idx / (n - 1)) * 120;
      const norm = (e.successRate - minRate) / span;
      const y = 35 - norm * 25;
      return { x, y };
    });
  }, [history]);

  if (!overview) return <div className="page">Loading academy...</div>;
  if (!overview.clubId) {
    return (
      <div className="page">
        <div className="card">
          Start a career to unlock academy data.
        </div>
      </div>
    );
  }

  const totalYouth = youth.length;
  const avgPotentialYouth =
    youth.length > 0
      ? youth.reduce((sum, y) => sum + (y.potential ?? 0), 0) / youth.length
      : null;
  const lastIntake = history?.entries[0];
  const promotionScore =
    history && history.entries.length
      ? history.entries.reduce((acc, e) => acc + e.successRate, 0) /
        history.entries.length
      : null;

  const describeProspect = (p: YouthPlayerSummary) => {
    const pot = p.potential ?? 0;
    const cur = p.currentAbility ?? 0;
    const gap = pot - cur;
    if (pot >= 85 && gap >= 10) {
      return 'Elite prospect – priority for development.';
    }
    if (pot >= 80) {
      return 'High-upside player who could become a starter.';
    }
    if (pot >= 75) {
      return 'Solid squad option with room to grow.';
    }
    return 'Depth option – may need a loan to prove himself.';
  };

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            Youth development
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faSchool} className="text-emerald-400" />
            Academy
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Level {overview.level} · Intake capacity {overview.intakeCapacity}{' '}
            · {totalYouth} players currently in youth squad
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          <div className="inline-flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Monthly budget</span>
            <span className="font-semibold">
              €{overview.monthlyBudget.toLocaleString()}
            </span>
          </div>
          <div className="inline-flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">Balance</span>
            <span className="font-semibold">
              €{overview.currentBalance.toLocaleString()}
            </span>
          </div>
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faGaugeHigh} className="text-sky-400" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Promotion rate
              </span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                    style={{
                      width: `${
                        promotionScore != null
                          ? Math.round(promotionScore * 100)
                          : 0
                      }%`
                    }}
                  />
                </div>
                <span className="text-xs">
                  {promotionScore != null
                    ? `${Math.round(promotionScore * 100)}%`
                    : '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {starProspects.length > 0 && (
        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faSeedling} className="text-emerald-400" />
            Star prospects
          </h2>
          <p className="text-[0.75rem] text-slate-400 mt-1">
            Top talents in your academy based on their potential and current ability.
          </p>
          <div className="mt-3 space-y-2 text-sm">
            {starProspects.map((p) => {
              const pot = p.potential ?? 0;
              const cur = p.currentAbility ?? 0;
              const ratio = pot > 0 ? Math.max(0, Math.min(1, cur / pot)) : 0;
              return (
                <div
                  key={p.id}
                  className="rounded-lg border border-slate-700/70 bg-slate-900/80 px-3 py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-100">
                        {p.name}
                      </span>
                      <span className="text-[0.7rem] text-slate-400">
                        {p.age} yrs · {p.position}
                      </span>
                    </div>
                    <div className="mt-1 text-[0.75rem] text-slate-400">
                      {describeProspect(p)}
                    </div>
                  </div>
                  <div className="w-full md:w-48 flex flex-col gap-1 text-[0.7rem] text-slate-300">
                    <div className="flex items-center justify-between">
                      <span>Dev progress</span>
                      <span>
                        {cur}/{pot}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                        style={{ width: `${Math.max(6, ratio * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div ref={historyRef} className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faChartBar} className="text-sky-400" />
            Intake history
          </h2>
          {history && history.entries.length > 0 ? (
            <>
              {successTrend.length > 1 && (
                <div className="mt-3">
                  <svg
                    width={140}
                    height={40}
                    viewBox="0 0 140 40"
                    className="rounded-md bg-slate-950/80 border border-slate-800"
                  >
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      strokeLinecap="round"
                      points={successTrend.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  </svg>
                  <p className="mt-1 text-[0.7rem] text-slate-500">
                    Success rate trend over seasons
                  </p>
                </div>
              )}
              <ul className="mt-3 space-y-2 text-sm max-h-72 overflow-auto pr-2">
                {history.entries.map((e, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <li
                      key={e.season}
                      className="flex items-center justify-between rounded-lg border border-slate-700/70 bg-slate-900/80 px-3 py-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-100">
                            {e.season}
                          </span>
                          {isLatest && (
                            <span className="text-[0.65rem] px-1.5 py-0.5 rounded-full bg-emerald-500/90 text-slate-950">
                              Latest
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          {e.count} players · avg potential {e.avgPotential.toFixed(1)} ·
                          cost €{e.cost.toLocaleString()}
                        </div>
                      </div>
                      <div className="flex flex-col items-end text-xs text-slate-300">
                        <span>Success</span>
                        <span className="font-semibold">
                          {(e.successRate * 100).toFixed(0)}%
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-sm text-slate-400 mt-2">No intake history yet.</p>
          )}
        </div>

        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faSeedling} className="text-emerald-400" />
            Youth squad
          </h2>
          <p className="text-[0.75rem] text-slate-400 mt-1">
            Prospects currently in your academy, with their current ability and potential.
          </p>
          {youth.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">No youth players at the moment.</p>
          ) : (
            <>
              {avgPotentialYouth != null && (
                <div className="mt-2 text-xs text-slate-300 flex items-center gap-2">
                  <span>Average potential:</span>
                  <span className="font-semibold">{avgPotentialYouth.toFixed(1)}</span>
                </div>
              )}
              <table className="table mt-2">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Pos</th>
                    <th>Cur</th>
                    <th>Pot</th>
                  </tr>
                </thead>
                <tbody>
                  {youth.map((y) => (
                    <tr key={y.id}>
                      <td>{y.name}</td>
                      <td>{y.age}</td>
                      <td>{y.position}</td>
                      <td>{y.currentAbility}</td>
                      <td>{y.potential}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

