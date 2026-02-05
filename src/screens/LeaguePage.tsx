import { useEffect, useMemo, useRef, useState } from 'react';
import { api, CareerSummary, ClubSummary, LeagueTableResponse } from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTable, faGaugeHigh, faTrophy } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const LeaguePage = () => {
  const [data, setData] = useState<LeagueTableResponse | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      let leagueId = careerRes.data.leagueId;
      if (!leagueId && activeClub) {
        const clubRes = await api.get<ClubSummary>('/club/current');
        leagueId = clubRes.data.leagueId ?? undefined;
      }
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const leagueToFetch = leagueId || 'en_premier_league';
      console.info('[LeaguePage] Loading table: leagueId from career=', careerRes.data.leagueId, '-> leagueToFetch=', leagueToFetch);
      const res = await api.get<LeagueTableResponse>(`/leagues/${leagueToFetch}/table`);
      setData(res.data);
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
  }, [data]);

  const top4 = useMemo(() => (data ? data.table.slice(0, 4) : []), [data]);
  const relegation = useMemo(() => (data ? data.table.slice(-3) : []), [data]);
  const midTableBattle = useMemo(() => {
    if (!data) return [];
    const midStart = Math.floor(data.table.length / 2) - 1;
    return data.table.slice(Math.max(0, midStart), midStart + 3);
  }, [data]);

  const avgGoalsPerGame = useMemo(() => {
    if (!data || !data.table.length) return null;
    const totalGames = data.table.reduce((sum, r) => sum + r.played, 0) / 2;
    const totalGoals = data.table.reduce((sum, r) => sum + r.goalsFor, 0);
    return totalGames > 0 ? totalGoals / totalGames : null;
  }, [data]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock league data.</div>
      </div>
    );
  }

  if (!data) return <div className="page">Loading league...</div>;

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            League table
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faTable} className="text-sky-400" />
            {data.name} {data.seasonYear}
          </h1>
          {avgGoalsPerGame != null && (
            <p className="mt-1 text-xs text-slate-400">
              {data.table.length} clubs · {avgGoalsPerGame.toFixed(2)} goals per game on average
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          {top4.length > 0 && (
            <div className="inline-flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Title race
              </span>
              <div className="flex items-center gap-2">
                <FontAwesomeIcon icon={faTrophy} className="text-amber-300" />
                <span className="font-semibold">
                  {top4[0].clubName}
                </span>
                <span className="text-[0.7rem] text-slate-400">
                  {top4[0].points} pts
                </span>
              </div>
            </div>
          )}
          {relegation.length > 0 && (
            <div className="inline-flex items-center gap-2">
              <FontAwesomeIcon icon={faGaugeHigh} className="text-rose-400" />
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  Relegation zone
                </span>
                <span className="text-[0.7rem] text-slate-300">
                  {relegation.map((r) => r.clubName).join(', ')}
                </span>
              </div>
            </div>
          )}
          {midTableBattle.length > 0 && (
            <div className="inline-flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Mid-table battle
              </span>
              <span className="text-[0.7rem] text-slate-300">
                {midTableBattle.map((r) => r.clubName).join(', ')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div
        ref={tableRef}
        className="card"
      >
        <table className="table text-sm">
          <thead>
            <tr>
              <th>#</th>
              <th>Club</th>
              <th>P</th>
              <th>W</th>
              <th>D</th>
              <th>L</th>
              <th>GF</th>
              <th>GA</th>
              <th>GD</th>
              <th>Pts</th>
              <th>PPG</th>
              <th>Gap</th>
            </tr>
          </thead>
          <tbody>
            {data.table.map((row) => {
              const goalDiff = row.goalsFor - row.goalsAgainst;
              const ppg = row.played > 0 ? row.points / row.played : 0;
              const gapToTop = row.points - data.table[0].points;
              const isTop4 = row.position <= 4;
              const isRelegation = row.position > data.table.length - 3;
              const rowClass = isTop4
                ? 'bg-emerald-500/5'
                : isRelegation
                ? 'bg-rose-500/5'
                : '';
              return (
                <tr key={row.clubId} className={rowClass}>
                  <td>{row.position}</td>
                  <td>{row.clubName}</td>
                  <td>{row.played}</td>
                  <td>{row.wins}</td>
                  <td>{row.draws}</td>
                  <td>{row.losses}</td>
                  <td>{row.goalsFor}</td>
                  <td>{row.goalsAgainst}</td>
                  <td>{goalDiff}</td>
                  <td>{row.points}</td>
                  <td>{ppg.toFixed(2)}</td>
                  <td>
                    {gapToTop === 0
                      ? 'Leader'
                      : gapToTop > 0
                      ? `+${gapToTop}`
                      : `${gapToTop}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

