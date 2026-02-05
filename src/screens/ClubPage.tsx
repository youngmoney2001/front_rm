import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  api,
  ClubSummary,
  ClubSeasonPhaseResponse,
  CareerSummary,
  SquadOverviewResponse,
  SquadComplianceResponse,
  FinanceOverviewResponse
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding,
  faCalendarAlt,
  faChartPie,
  faShieldHalved,
  faCoins,
  faTrophy,
  faUsers,
  faFutbol,
  faHandshake,
  faUserGraduate,
  faStethoscope,
  faEnvelope,
  faNewspaper,
  faCircleCheck,
  faCircleExclamation
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const ClubPage = () => {
  const [club, setClub] = useState<ClubSummary | null>(null);
  const [seasonPhase, setSeasonPhase] = useState<ClubSeasonPhaseResponse | null>(null);
  const [career, setCareer] = useState<CareerSummary | null>(null);
  const [squadOverview, setSquadOverview] = useState<SquadOverviewResponse | null>(null);
  const [compliance, setCompliance] = useState<SquadComplianceResponse | null>(null);
  const [finances, setFinances] = useState<FinanceOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [
          clubRes,
          phaseRes,
          careerRes,
          squadRes,
          complianceRes,
          financesRes
        ] = await Promise.all([
          api.get<ClubSummary>('/club/current').catch(() => ({ data: null })),
          api.get<ClubSeasonPhaseResponse>('/club/season-phase').catch(() => ({ data: null })),
          api.get<CareerSummary>('/career').catch(() => ({ data: null })),
          api.get<SquadOverviewResponse>('/squad/overview').catch(() => ({ data: null })),
          api.get<SquadComplianceResponse>('/squad/compliance').catch(() => ({ data: null })),
          api.get<FinanceOverviewResponse>('/finances/overview').catch(() => ({ data: null }))
        ]);
        setClub(clubRes.data ?? null);
        setSeasonPhase(phaseRes.data ?? null);
        setCareer(careerRes.data ?? null);
        setSquadOverview(squadRes.data ?? null);
        setCompliance(complianceRes.data ?? null);
        setFinances(financesRes.data ?? null);
        setHasCareer(Boolean(careerRes.data?.currentClubId));
      } finally {
        setLoading(false);
      }
    };
    load().catch(console.error);
  }, []);

  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current, { opacity: 0, y: 10, duration: 0.35, ease: 'power2.out' });
    }
  }, [club?.id]);

  if (loading) {
    return (
      <div className="page">
        <div className="card">Loading club data…</div>
      </div>
    );
  }

  if (hasCareer === false || !club) {
    return (
      <div className="page">
        <div className="card">
          <p className="text-slate-300">Start a career to access your club.</p>
          <Link to="/career/new" className="text-emerald-400 hover:underline mt-2 inline-block">
            Start career →
          </Link>
        </div>
      </div>
    );
  }

  const winRate =
    career && career.totalMatches > 0
      ? Math.round((career.wins / career.totalMatches) * 100)
      : null;

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl border border-slate-700/50"
      >
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">
          Club management
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2 text-slate-100">
          <FontAwesomeIcon icon={faBuilding} className="text-amber-400" />
          {club.name}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {club.leagueName ?? 'No league'} {club.country && ` · ${club.city ?? ''}, ${club.country}`}
        </p>
      </div>

      {/* Season phase (ClubManager.advance_season_phase) */}
      {seasonPhase && (
        <div className="rounded-2xl bg-slate-950/95 border border-sky-500/20 p-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-2">
            <FontAwesomeIcon icon={faCalendarAlt} className="text-sky-400" />
            Season phase
          </h2>
          <p className="text-slate-300">
            <span className="font-medium text-sky-300">{seasonPhase.label}</span>
            <span className="text-slate-500 text-xs ml-2">(month {seasonPhase.month})</span>
          </p>
        </div>
      )}

      {/* Club info: reputation, budget, objective (ClubManager.get_club_status_report) */}
      <div className="rounded-2xl bg-slate-950/95 border border-slate-700/60 p-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
          <FontAwesomeIcon icon={faChartPie} className="text-emerald-400" />
          Club at a glance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          {club.reputation != null && (
            <div>
              <span className="text-slate-500">Reputation</span>
              <div className="font-semibold text-slate-200">{club.reputation}</div>
            </div>
          )}
          {club.budget && (
            <>
              <div>
                <span className="text-slate-500">Transfer budget</span>
                <div className="font-semibold text-emerald-300">
                  €{(club.budget.transfer ?? 0).toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-slate-500">Wage budget</span>
                <div className="font-semibold text-slate-200">
                  €{(club.budget.wages ?? 0).toLocaleString()}/wk
                </div>
              </div>
            </>
          )}
          {club.seasonObjective && (
            <div>
              <span className="text-slate-500">Season objective</span>
              <div className="font-semibold text-amber-300">{club.seasonObjective}</div>
            </div>
          )}
          {club.boardConfidence && (
            <div>
              <span className="text-slate-500">Board confidence</span>
              <div className="font-semibold text-slate-200">{club.boardConfidence}</div>
            </div>
          )}
          {club.fanMood && (
            <div>
              <span className="text-slate-500">Fan mood</span>
              <div className="font-semibold text-slate-200">{club.fanMood}</div>
            </div>
          )}
          {club.recentFormTag && (
            <div>
              <span className="text-slate-500">Recent form</span>
              <div className="font-semibold text-slate-200">{club.recentFormTag}</div>
            </div>
          )}
        </div>
      </div>

      {/* Squad overview (TeamService.get_squad_overview) */}
      {squadOverview && squadOverview.player_count > 0 && (
        <div className="rounded-2xl bg-slate-950/95 border border-emerald-500/20 p-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
            <FontAwesomeIcon icon={faUsers} className="text-emerald-400" />
            Squad at a glance
          </h2>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-slate-400">Players: <strong className="text-slate-200">{squadOverview.player_count}</strong></span>
            <span className="text-slate-400">Available: <strong className="text-slate-200">{squadOverview.available_players}</strong></span>
            <span className="text-slate-400">Value: <strong className="text-slate-200">€{squadOverview.total_value.toLocaleString()}</strong></span>
            <span className="text-slate-400">Avg ability: <strong className="text-slate-200">{squadOverview.average_ability}</strong></span>
            <span className="text-slate-400">Balance: <strong className="text-slate-200">{Math.round((squadOverview.squad_balance_score ?? 0) * 100)}%</strong></span>
            {squadOverview.preferred_formation && (
              <span className="text-slate-400">Formation: <strong className="text-slate-200">{squadOverview.preferred_formation}</strong></span>
            )}
          </div>
          <Link to="/squad" className="text-xs text-emerald-400 hover:underline mt-2 inline-block">
            Manage squad →
          </Link>
        </div>
      )}

      {/* Squad compliance (TeamService.validate_squad_compliance) */}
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
        </div>
      )}

      {/* Finances (FinanceManager) */}
      {finances && (
        <div className="rounded-2xl bg-slate-950/95 border border-amber-500/20 p-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
            <FontAwesomeIcon icon={faCoins} className="text-amber-400" />
            Finances at a glance
          </h2>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-slate-400">Balance: <strong className="text-slate-200">€{finances.currentBalance?.toLocaleString() ?? '—'}</strong></span>
            <span className="text-slate-400">Wage bill: <strong className="text-slate-200">€{finances.monthlyWageBill?.toLocaleString() ?? '—'}/mo</strong></span>
            <span className="text-slate-400">Transfer budget: <strong className="text-emerald-300">€{finances.transferBudget?.toLocaleString() ?? '—'}</strong></span>
            <span className="text-slate-400">FFP: <strong className="text-slate-200">{finances.ffpStatus ?? '—'}</strong></span>
          </div>
          <Link to="/finances" className="text-xs text-amber-400 hover:underline mt-2 inline-block">
            Full finances →
          </Link>
        </div>
      )}

      {/* Career stats (Coach / CareerSummary) */}
      {career && (
        <div className="rounded-2xl bg-slate-950/95 border border-slate-700/60 p-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
            <FontAwesomeIcon icon={faTrophy} className="text-amber-400" />
            Career at this club
          </h2>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-slate-400">Matches: <strong className="text-slate-200">{career.totalMatches}</strong></span>
            <span className="text-slate-400">W–D–L: <strong className="text-slate-200">{career.wins}–{career.draws}–{career.losses}</strong></span>
            {winRate != null && (
              <span className="text-slate-400">Win rate: <strong className="text-slate-200">{winRate}%</strong></span>
            )}
            <span className="text-slate-400">Goals: <strong className="text-slate-200">{career.goalsScored}–{career.goalsConceded}</strong></span>
            {career.trophies?.length > 0 && (
              <span className="text-slate-400">Trophies: <strong className="text-amber-300">{career.trophies.length}</strong></span>
            )}
          </div>
          <Link to="/career/coach" className="text-xs text-sky-400 hover:underline mt-2 inline-block">
            Coach career →
          </Link>
        </div>
      )}

      {/* Quick links: Squad, Tactics, Transfers, Finances, Staff, Academy, Medical, Inbox (ClubManager services) */}
      <div className="rounded-2xl bg-slate-950/95 border border-slate-700/60 p-4">
        <h2 className="text-sm font-semibold text-slate-200 mb-3">Quick access</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Link
            to="/squad"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faUsers} className="text-emerald-400" />
            Squad
          </Link>
          <Link
            to="/tactics"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faFutbol} className="text-sky-400" />
            Tactics
          </Link>
          <Link
            to="/transfers"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faHandshake} className="text-amber-400" />
            Transfers
          </Link>
          <Link
            to="/finances"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faCoins} className="text-amber-300" />
            Finances
          </Link>
          <Link
            to="/staff"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faUsers} className="text-slate-400" />
            Staff
          </Link>
          <Link
            to="/academy"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faUserGraduate} className="text-emerald-300" />
            Academy
          </Link>
          <Link
            to="/medical"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faStethoscope} className="text-rose-400" />
            Medical
          </Link>
          <Link
            to="/inbox"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faEnvelope} className="text-sky-300" />
            Inbox
          </Link>
          <Link
            to="/press"
            className="flex items-center gap-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 px-3 py-2 text-sm text-slate-200"
          >
            <FontAwesomeIcon icon={faNewspaper} className="text-slate-400" />
            Press
          </Link>
        </div>
      </div>
    </div>
  );
};
