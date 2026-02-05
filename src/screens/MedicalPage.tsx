import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  api,
  CareerSummary,
  InjuriesResponse,
  InjurySummary,
  PlayerIssue,
  SquadEmotionStateResponse
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBriefcaseMedical, faGaugeHigh, faUserInjured } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const MedicalPage = () => {
  const [injuries, setInjuries] = useState<InjurySummary[]>([]);
  const [squadEmotions, setSquadEmotions] = useState<SquadEmotionStateResponse | null>(null);
  const [issues, setIssues] = useState<PlayerIssue[]>([]);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const [injuriesRes, emotionsRes, issuesRes] = await Promise.all([
        api.get<InjuriesResponse>('/medical/injuries'),
        api.get<SquadEmotionStateResponse>('/squad/emotions'),
        api.get<PlayerIssue[]>('/squad/issues')
      ]);
      setInjuries(injuriesRes.data.injuries);
      setSquadEmotions(emotionsRes.data);
      setIssues(issuesRes.data);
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
  }, [injuries.length]);

  const totalInjuries = injuries.length;
  const severeCount = injuries.filter((i) => i.severity === 'severe').length;
  const mediumCount = injuries.filter((i) => i.severity === 'medium').length;
  const minorCount = injuries.filter((i) => i.severity === 'minor').length;

  const riskScore = useMemo(() => {
    if (!injuries.length) return 0;
    const score =
      severeCount * 3 + mediumCount * 2 + minorCount * 1;
    const maxScore = injuries.length * 3;
    return Math.max(0, Math.min(1, score / maxScore));
  }, [injuries, severeCount, mediumCount, minorCount]);

  const riskLabel =
    riskScore < 0.33
      ? 'Low risk – manageable'
      : riskScore < 0.66
      ? 'Medium risk – monitor workload'
      : 'High risk – reduce intensity';

  const withDaysOut = useMemo(() => {
    return injuries.map((i) => {
      const injured = i.injuredOn ? new Date(i.injuredOn) : null;
      const ret = i.estimatedReturnDate ? new Date(i.estimatedReturnDate) : null;
      let daysOut: number | null = null;
      if (injured && ret && !Number.isNaN(injured.getTime()) && !Number.isNaN(ret.getTime())) {
        daysOut = Math.max(
          0,
          Math.round((ret.getTime() - injured.getTime()) / (1000 * 60 * 60 * 24))
        );
      }
      return { ...i, daysOut };
    });
  }, [injuries]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock medical data.</div>
      </div>
    );
  }

  const longestSpells = useMemo(
    () =>
      withDaysOut
        .filter((i) => i.daysOut != null)
        .sort((a, b) => (b.daysOut ?? 0) - (a.daysOut ?? 0))
        .slice(0, 3),
    [withDaysOut]
  );

  const issueMap = useMemo(() => {
    const map = new Map<string, PlayerIssue>();
    for (const issue of issues) {
      map.set(issue.playerId, issue);
    }
    return map;
  }, [issues]);

  const emotionMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of squadEmotions?.players ?? []) {
      if (p.emotionTag) {
        map.set(p.playerId, p.emotionTag);
      }
    }
    return map;
  }, [squadEmotions]);

  const getIssueNote = (playerId: string) => {
    const emotion = emotionMap.get(playerId);
    if (emotion !== 'very_unhappy') return null;
    const issue = issueMap.get(playerId);
    return issue?.message || 'Struggling with morale due to limited minutes.';
  };

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            Medical & fitness
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faBriefcaseMedical} className="text-rose-400" />
            Medical Center
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {totalInjuries} active injuries · {severeCount} severe · {mediumCount} medium ·{' '}
            {minorCount} minor
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faUserInjured} className="text-rose-300" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Injury load
              </span>
              <span className="text-sm font-semibold">
                {totalInjuries === 0 ? 'No injuries' : `${totalInjuries} players out`}
              </span>
            </div>
          </div>
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faGaugeHigh} className="text-amber-300" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Risk level
              </span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                    style={{ width: `${Math.round(riskScore * 100)}%` }}
                  />
                </div>
                <span className="text-[0.65rem] text-slate-400">
                  {riskLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {longestSpells.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-200 mb-2">
            Longest spells on the sidelines
          </h2>
          <p className="text-[0.75rem] text-slate-400 mb-2">
            Players facing the longest expected absence based on injury dates.
          </p>
          <div className="space-y-1.5 text-sm">
            {longestSpells.map((i) => (
              <div
                key={i.playerId}
                className="flex items-center justify-between rounded-lg border border-slate-700/70 bg-slate-900/80 px-3 py-1.5"
              >
                <div>
                  <div className="font-semibold text-slate-100">
                    <Link to={`/players/${i.playerId}`} className="hover:underline">
                      {i.playerName}
                    </Link>
                  </div>
                  <div className="text-[0.7rem] text-slate-400">
                    {i.type} · {i.severity} · injured on {i.injuredOn || '-'}
                  </div>
                  {getIssueNote(i.playerId) && (
                    <div className="text-[0.7rem] text-amber-300 mt-1">
                      {getIssueNote(i.playerId)}
                    </div>
                  )}
                </div>
                <div className="text-right text-[0.7rem] text-slate-300">
                  <div>Expected out</div>
                  <div className="font-semibold">
                    {i.daysOut != null ? `${i.daysOut} days` : 'N/A'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div ref={tableRef}>
        {injuries.length === 0 ? (
          <div className="card text-sm text-slate-300">
            No active injuries. Your squad is fully available.
          </div>
        ) : (
          <div className="card">
            <h2 className="text-sm font-semibold text-slate-200 mb-2">
              Injury list
            </h2>
            <table className="table text-sm">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Type</th>
                  <th>Severity</th>
                  <th>Injured on</th>
                  <th>Expected return</th>
                  <th>Days out</th>
                </tr>
              </thead>
              <tbody>
                {withDaysOut.map((i) => (
                  <tr key={i.playerId}>
                    <td>
                      <Link to={`/players/${i.playerId}`} className="hover:underline">
                        {i.playerName}
                      </Link>
                      {getIssueNote(i.playerId) && (
                        <div className="text-[0.7rem] text-amber-300">
                          {getIssueNote(i.playerId)}
                        </div>
                      )}
                    </td>
                    <td>{i.type}</td>
                    <td>{i.severity}</td>
                    <td>{i.injuredOn || '-'}</td>
                    <td>{i.estimatedReturnDate || '-'}</td>
                    <td>{i.daysOut != null ? i.daysOut : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

