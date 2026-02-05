import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  api,
  CareerSummary,
  PlayerIssue,
  SquadPlayer,
  SquadResponse,
  SquadAnalyticsResponse,
  SquadOverviewResponse,
  SquadComplianceResponse
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUsers,
  faTriangleExclamation,
  faChartPie,
  faUserPlus,
  faShieldHalved,
  faCircleCheck,
  faCircleExclamation,
  faSort,
  faFutbol
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

const FORMATIONS = ['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '4-1-2-1-2', '5-3-2'] as const;
const SORT_OPTIONS = ['position', 'age', 'overall', 'potential'] as const;
type SortKey = (typeof SORT_OPTIONS)[number];

function positionGroup(pos: string | null | undefined): string {
  if (!pos) return 'Other';
  const p = (pos as string).toUpperCase();
  if (p === 'GK') return 'Goalkeepers';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(p)) return 'Defenders';
  if (['DM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW'].includes(p)) return 'Midfielders';
  if (['ST', 'CF'].includes(p)) return 'Forwards';
  return 'Other';
}

function formatContractDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

export const SquadPage = () => {
  const [players, setPlayers] = useState<SquadPlayer[]>([]);
  const [issues, setIssues] = useState<PlayerIssue[]>([]);
  const [analytics, setAnalytics] = useState<SquadAnalyticsResponse | null>(null);
  const [overview, setOverview] = useState<SquadOverviewResponse | null>(null);
  const [compliance, setCompliance] = useState<SquadComplianceResponse | null>(null);
  const [formation, setFormation] = useState<string>('4-3-3');
  const [sortBy, setSortBy] = useState<SortKey>('position');
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('onboarding_progress');
    let parsed = { squadVisited: true, tacticsVisited: false, nextMatchReady: false };
    if (stored) {
      try {
        parsed = { ...parsed, ...JSON.parse(stored), squadVisited: true };
      } catch {
        parsed = { squadVisited: true, tacticsVisited: false, nextMatchReady: false };
      }
    }
    localStorage.setItem('onboarding_progress', JSON.stringify(parsed));
  }, []);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      const [squadRes, issuesRes, analyticsRes, overviewRes, complianceRes] = await Promise.all([
        api.get<SquadResponse>('/squad'),
        api.get<PlayerIssue[]>('/squad/issues'),
        api.get<SquadAnalyticsResponse>(`/squad/analytics?formation=${formation}`).catch(() => ({ data: null })),
        api.get<SquadOverviewResponse>('/squad/overview').catch(() => ({ data: null })),
        api.get<SquadComplianceResponse>(`/squad/compliance?formation=${formation}`).catch(() => ({ data: null }))
      ]);
      setPlayers(squadRes.data.players);
      setIssues(issuesRes.data);
      setAnalytics(analyticsRes.data ?? null);
      setOverview(overviewRes.data ?? null);
      setCompliance(complianceRes.data ?? null);
    };
    load().catch(console.error);
  }, [formation]);

  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out'
      });
    }
    if (listRef.current) {
      gsap.from(listRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [players.length, issues.length]);

  const issueMap = useMemo(() => {
    const map = new Map<string, PlayerIssue>();
    for (const issue of issues) {
      map.set(issue.playerId, issue);
    }
    return map;
  }, [issues]);

  const filteredPlayers = useMemo(() => {
    if (!showIssuesOnly) return players;
    return players.filter((p) => issueMap.has(p.id));
  }, [players, showIssuesOnly, issueMap]);

  const sortedPlayers = useMemo(() => {
    const list = [...filteredPlayers];
    if (sortBy === 'position') {
      list.sort((a, b) => positionGroup(a.position).localeCompare(positionGroup(b.position)) || (a.position || '').localeCompare(b.position || ''));
    } else if (sortBy === 'age') {
      list.sort((a, b) => (a.age ?? 0) - (b.age ?? 0));
    } else if (sortBy === 'overall') {
      list.sort((a, b) => (b.overall ?? 0) - (a.overall ?? 0));
    } else if (sortBy === 'potential') {
      list.sort((a, b) => (b.potential ?? 0) - (a.potential ?? 0));
    }
    return list;
  }, [filteredPlayers, sortBy]);

  const groupedByPosition = useMemo(() => {
    const groups: Record<string, SquadPlayer[]> = {};
    for (const p of sortedPlayers) {
      const group = positionGroup(p.position);
      if (!groups[group]) groups[group] = [];
      groups[group].push(p);
    }
    const order = ['Goalkeepers', 'Defenders', 'Midfielders', 'Forwards', 'Other'];
    return order.filter((g) => groups[g]?.length).map((g) => [g, groups[g]] as const);
  }, [sortedPlayers]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock squad data.</div>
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
            Squad management
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faUsers} className="text-emerald-300" />
            Squad
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {overview ? `${overview.player_count} players · ${overview.available_players} available` : `${players.length} players`} · {issues.length} active issues
          </p>
        </div>
        <label className="text-xs flex items-center gap-2 bg-slate-900/80 border border-slate-700/60 px-3 py-1.5 rounded-full">
          <input
            type="checkbox"
            checked={showIssuesOnly}
            onChange={(e) => setShowIssuesOnly(e.target.checked)}
          />
          Show issues only
        </label>
      </div>

      {overview && overview.player_count > 0 && (
        <div className="rounded-2xl bg-slate-950/95 border border-slate-700/60 p-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
            <FontAwesomeIcon icon={faFutbol} className="text-emerald-400" />
            Squad overview
          </h2>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-slate-400">Players: <strong className="text-slate-200">{overview.player_count}</strong></span>
            <span className="text-slate-400">Available: <strong className="text-slate-200">{overview.available_players}</strong></span>
            <span className="text-slate-400">Value: <strong className="text-slate-200">€{overview.total_value.toLocaleString()}</strong></span>
            <span className="text-slate-400">Avg ability: <strong className="text-slate-200">{overview.average_ability}</strong></span>
            <span className="text-slate-400">Avg age: <strong className="text-slate-200">{overview.average_age}</strong></span>
            <span className="text-slate-400">Balance: <strong className="text-slate-200">{Math.round((overview.squad_balance_score ?? 0) * 100)}%</strong></span>
            {overview.preferred_formation && (
              <span className="text-slate-400">Formation: <strong className="text-slate-200">{overview.preferred_formation}</strong></span>
            )}
          </div>
        </div>
      )}

      {compliance && (
        <div className="rounded-2xl bg-slate-950/95 border border-slate-700/60 p-4 flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <FontAwesomeIcon icon={faShieldHalved} className="text-sky-400" />
            Squad compliance
          </h2>
          {compliance.is_compliant ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs">
              <FontAwesomeIcon icon={faCircleCheck} /> Compliant
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs">
              <FontAwesomeIcon icon={faCircleExclamation} /> {compliance.critical.length} critical gap(s)
            </span>
          )}
          {compliance.warnings.length > 0 && (
            <span className="text-amber-300 text-xs">Warnings: {compliance.warnings.join(', ')}</span>
          )}
          {compliance.critical.length > 0 && (
            <span className="text-rose-300 text-xs">Critical: {compliance.critical.join(', ')}</span>
          )}
        </div>
      )}

      {analytics && analytics.total_players > 0 && (
        <div className="rounded-2xl bg-slate-950/95 border border-emerald-500/20 p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <FontAwesomeIcon icon={faChartPie} className="text-emerald-400" />
            Squad analytics
          </h2>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-slate-400">Balance score: <strong className="text-slate-200">{((analytics.squad_balance_score ?? 0) * 100).toFixed(0)}%</strong></span>
            <span className="text-slate-400">Avg age: <strong className="text-slate-200">{(analytics.average_age ?? 0).toFixed(1)}</strong></span>
            <span className="text-slate-400">Avg ability: <strong className="text-slate-200">{(analytics.average_ability ?? 0).toFixed(1)}</strong></span>
            <span className="text-slate-400">Total value: <strong className="text-slate-200">{(analytics.total_value ?? 0).toLocaleString()}€</strong></span>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="text-[0.7rem] text-slate-500">Formation:</span>
            <select
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs text-slate-200"
              value={formation}
              onChange={(e) => setFormation(e.target.value)}
            >
              {FORMATIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          {analytics.needs && analytics.needs.length > 0 && (
            <div>
              <h3 className="text-[0.7rem] uppercase tracking-wide text-amber-400 flex items-center gap-1 mb-1">
                <FontAwesomeIcon icon={faUserPlus} />
                Recruitment priorities
              </h3>
              <ul className="flex flex-wrap gap-2">
                {analytics.needs.map((n, i) => (
                  <li
                    key={i}
                    className={`px-2 py-1 rounded-full text-xs border ${
                      n.priority === 'critical' ? 'bg-rose-500/20 border-rose-500/50 text-rose-300' :
                      n.priority === 'high' ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' :
                      'bg-slate-800 border-slate-600 text-slate-300'
                    }`}
                  >
                    {n.position}: {n.current_cover}/{n.required_cover} · {n.priority} {n.urgency === 'IMMEDIATE' ? '· Now' : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div ref={listRef} className="card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-200">
            Player list
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <FontAwesomeIcon icon={faSort} className="text-slate-500" />
            <select
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-slate-200"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o} value={o}>Sort by {o}</option>
              ))}
            </select>
          </div>
        </div>
        {sortedPlayers.length === 0 ? (
          <p className="text-sm text-slate-400">No players to display.</p>
        ) : (
          <div className="space-y-4">
            {groupedByPosition.map(([groupName, groupPlayers]) => (
              <div key={groupName}>
                <h3 className="text-[0.7rem] uppercase tracking-wide text-slate-500 mb-2">{groupName} ({groupPlayers.length})</h3>
                <div className="space-y-2 text-sm">
                  {groupPlayers.map((p) => {
                    const issue = issueMap.get(p.id);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-slate-700/70 bg-slate-900/80 px-3 py-2"
                      >
                        <div>
                          <div className="font-semibold text-slate-100">
                            <Link to={`/players/${p.id}`} className="hover:underline">
                              {p.name}
                            </Link>
                          </div>
                          <div className="text-[0.7rem] text-slate-400">
                            {p.position || 'Unknown position'} · Overall {p.overall ?? '--'} · Potential {p.potential ?? '--'}
                          </div>
                          {(p.wage != null || p.contract_expires) && (
                            <div className="text-[0.7rem] text-slate-500 mt-0.5">
                              {p.wage != null && <span>€{Number(p.wage).toLocaleString()}/week</span>}
                              {p.wage != null && p.contract_expires && ' · '}
                              {p.contract_expires && (
                                <span>Contract until {formatContractDate(p.contract_expires)}</span>
                              )}
                            </div>
                          )}
                          {p.traits && p.traits.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {p.traits.slice(0, 5).map((t) => (
                                <span
                                  key={t}
                                  className="inline-block px-1.5 py-0.5 rounded text-[0.65rem] bg-slate-700/80 text-slate-300 border border-slate-600/60"
                                >
                                  {t}
                                </span>
                              ))}
                              {p.traits.length > 5 && (
                                <span className="text-[0.65rem] text-slate-500">+{p.traits.length - 5}</span>
                              )}
                            </div>
                          )}
                          {issue && (
                            <div className="mt-1 inline-flex items-center gap-1 text-[0.7rem] text-amber-300">
                              <FontAwesomeIcon icon={faTriangleExclamation} />
                              {issue.message}
                            </div>
                          )}
                        </div>
                        <div className="text-right text-[0.7rem] text-slate-300">
                          <div>Morale: {p.morale ?? '--'}</div>
                          <div>Fitness: {p.fitness ?? '--'}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
