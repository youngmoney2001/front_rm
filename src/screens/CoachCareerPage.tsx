import { useEffect, useMemo, useState } from 'react';
import {
  api,
  CareerSummary,
  CoachSummary,
  ClubSummary,
  CoachSackingRiskResponse,
  CoachSatisfactionResponse,
} from '../api/client';
import {
  faUserTie,
  faTrophy,
  faClipboardList,
  faShieldHalved,
  faGaugeHigh,
  faExclamationTriangle,
  faChartLine,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const RISK_LABELS: Record<string, { label: string; color: string }> = {
  low: { label: 'Job secure', color: 'text-emerald-400' },
  medium: { label: 'Stable', color: 'text-sky-400' },
  high: { label: 'Under pressure', color: 'text-amber-400' },
  critical: { label: 'At risk', color: 'text-rose-400' },
  'n/a': { label: '—', color: 'text-slate-500' },
};

const TRIGGER_LABELS: Record<string, string> = {
  poor_recent_form: 'Poor recent form',
  dressing_room_unrest: 'Dressing room unrest',
  high_salary_burden: 'High salary burden',
};

export const CoachCareerPage = () => {
  const [coach, setCoach] = useState<CoachSummary | null>(null);
  const [club, setClub] = useState<ClubSummary | null>(null);
  const [career, setCareer] = useState<CareerSummary | null>(null);
  const [sackingRisk, setSackingRisk] = useState<CoachSackingRiskResponse | null>(null);
  const [satisfaction, setSatisfaction] = useState<CoachSatisfactionResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [coachRes, clubRes, careerRes, riskRes, satRes] = await Promise.all([
        api.get<CoachSummary>('/coach/current'),
        api.get<ClubSummary>('/club/current'),
        api.get<CareerSummary>('/career'),
        api.get<CoachSackingRiskResponse>('/coach/sacking-risk').catch(() => ({ data: null })),
        api.get<CoachSatisfactionResponse>('/coach/satisfaction').catch(() => ({ data: null })),
      ]);
      setCoach(coachRes.data);
      setClub(clubRes.data);
      setCareer(careerRes.data);
      setSackingRisk(riskRes.data ?? null);
      setSatisfaction(satRes.data ?? null);
      setLoading(false);
    };
    load().catch(() => setLoading(false));
  }, []);

  const trophies = useMemo(() => career?.trophies ?? [], [career]);
  const specialties = useMemo(() => coach?.specialties ?? [], [coach]);
  const clubsManaged = useMemo(() => coach?.career?.clubsManaged ?? [], [coach]);
  const seasonObjective =
    club?.seasonObjective ||
    (club?.id && club.id !== 'club_unknown'
      ? 'pending (objective will appear after first save)'
      : 'start a career to set objective');

  const riskInfo = useMemo(
    () => RISK_LABELS[sackingRisk?.risk_level ?? 'n/a'] ?? RISK_LABELS['n/a'],
    [sackingRisk?.risk_level],
  );
  const xpCurrent = coach?.experiencePoints ?? 0;
  const xpNext = coach?.experienceToNextLevel ?? 100;
  const xpPct = xpNext > 0 ? Math.min(100, (xpCurrent / xpNext) * 100) : 0;

  if (loading) {
    return (
      <div className="page">
        <div className="card">Loading coach career...</div>
      </div>
    );
  }

  return (
    <div className="page space-y-6">
      <div className="rounded-2xl bg-slate-950/95 p-4 md:p-6 border border-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-amber-500/30 to-sky-500/20 flex items-center justify-center border border-slate-700">
            <FontAwesomeIcon icon={faUserTie} className="text-2xl text-amber-300" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-100 tracking-tight">
              {coach?.name || 'Coach career'}
            </h1>
            <p className="text-slate-400 mt-0.5">
              {club?.name ? `${club.name} · ${club.city || ''} ${club.country || ''}` : 'No club assigned'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-200">
              Reputation {coach?.reputation ?? career?.reputation ?? 50}
            </span>
            {(coach?.level ?? 0) > 0 && (
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Level {coach?.level}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="card">
          <div className="text-slate-400 mb-1 text-xs uppercase tracking-wide">Profile</div>
          <div className="text-slate-100 font-semibold mb-2">{coach?.name || 'Unknown coach'}</div>
          <div className="text-slate-300 text-sm space-y-1">
            <div>Nationality: {coach?.nationality != null && coach.nationality !== '' ? coach.nationality : 'N/A'}</div>
            <div>Age: {coach?.age != null && coach.age !== undefined ? coach.age : 'N/A'}</div>
            <div>Reputation: {coach?.reputation ?? career?.reputation ?? 50}</div>
            <div>Preferred formation: {coach?.preferredFormation || 'N/A'}</div>
            <div>Traits: {Array.isArray(specialties) && specialties.length > 0 ? specialties.join(', ') : 'N/A'}</div>
          </div>
        </div>

        <div className="card border border-amber-500/20 bg-slate-950/80">
          <div className="flex items-center gap-2 text-slate-400 mb-2 text-xs uppercase tracking-wide">
            <FontAwesomeIcon icon={faChartLine} className="text-amber-400" />
            Progression (CoachService)
          </div>
          <div className="text-slate-200 font-semibold mb-1">
            {xpCurrent} XP {coach?.experienceToNextLevel != null ? `/ ${coach.experienceToNextLevel} next level` : ''}
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden mt-2">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          {(coach?.level ?? 0) > 0 && (
            <p className="text-[0.7rem] text-slate-500 mt-1">Level {coach?.level} · XP from matches and performance</p>
          )}
        </div>

        <div className="card">
          <div className="text-slate-400 mb-1 text-xs uppercase tracking-wide">Season objective</div>
          <div className="text-lg font-semibold text-slate-100">{seasonObjective}</div>
          <div className="text-slate-400 text-sm mt-2">Board confidence: {club?.boardConfidence || 'medium'}</div>
          <div className="text-slate-400 text-sm">Fan mood: {club?.fanMood || 'neutral'}</div>
        </div>

        {sackingRisk && (sackingRisk.risk_level !== 'n/a' || sackingRisk.triggers.length > 0) && (
          <div className="card border border-slate-700 bg-slate-950/80">
            <div className="flex items-center gap-2 text-slate-400 mb-2 text-xs uppercase tracking-wide">
              <FontAwesomeIcon icon={faShieldHalved} className="text-sky-400" />
              Job security (CoachManager)
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`font-semibold ${riskInfo.color}`}>{riskInfo.label}</span>
              {sackingRisk.board_confidence != null && (
                <span className="text-slate-400 text-sm">Board: {sackingRisk.board_confidence}%</span>
              )}
            </div>
            {sackingRisk.recent_win_rate != null && (
              <p className="text-slate-300 text-sm">Recent win rate: {(sackingRisk.recent_win_rate * 100).toFixed(0)}%</p>
            )}
            {sackingRisk.grace_period_remaining != null && sackingRisk.grace_period_remaining > 0 && (
              <p className="text-slate-400 text-xs mt-1">Grace period: {sackingRisk.grace_period_remaining} matches</p>
            )}
            {sackingRisk.triggers.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {sackingRisk.triggers.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 text-[0.7rem] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30"
                  >
                    <FontAwesomeIcon icon={faExclamationTriangle} className="text-[0.6rem]" />
                    {TRIGGER_LABELS[t] ?? t}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {satisfaction != null && (
          <div className="card border border-emerald-500/20 bg-slate-950/80">
            <div className="flex items-center gap-2 text-slate-400 mb-2 text-xs uppercase tracking-wide">
              <FontAwesomeIcon icon={faGaugeHigh} className="text-emerald-400" />
              Coach satisfaction
            </div>
            <div className="text-2xl font-bold text-emerald-300">
              {Math.round((satisfaction.satisfaction ?? 0) * 100)}%
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden mt-2">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                style={{ width: `${(satisfaction.satisfaction ?? 0) * 100}%` }}
              />
            </div>
            <p className="text-[0.7rem] text-slate-500 mt-1">Results, budget, squad quality, board support</p>
          </div>
        )}

        <div className="card">
          <div className="flex items-center gap-2 text-slate-400 mb-2 text-xs uppercase tracking-wide">
            <FontAwesomeIcon icon={faClipboardList} />
            Career stats
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-300 text-sm">
            <div>Matches: {career?.totalMatches ?? 0}</div>
            <div>Wins: {career?.wins ?? 0}</div>
            <div>Draws: {career?.draws ?? 0}</div>
            <div>Losses: {career?.losses ?? 0}</div>
            <div>Goals scored: {career?.goalsScored ?? 0}</div>
            <div>Goals conceded: {career?.goalsConceded ?? 0}</div>
          </div>
          <div className="text-slate-200 font-semibold mt-2">
            Win rate: {coach?.career?.winPercentage?.toFixed(1) ?? '0.0'}%
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 text-slate-400 mb-2 text-xs uppercase tracking-wide">
            <FontAwesomeIcon icon={faTrophy} />
            Trophies
          </div>
          {trophies.length === 0 ? (
            <div className="text-slate-400 text-sm">No trophies yet.</div>
          ) : (
            <ul className="text-slate-300 text-sm space-y-1">
              {trophies.map((trophy) => (
                <li key={trophy}>{trophy}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="card md:col-span-2 lg:col-span-1">
          <div className="text-slate-400 mb-2 text-xs uppercase tracking-wide">Career history</div>
          {clubsManaged.length === 0 ? (
            <div className="text-slate-400 text-sm">No previous clubs yet.</div>
          ) : (
            <ul className="text-slate-300 text-sm space-y-1">
              {clubsManaged.map((entry, index) => (
                <li key={`${entry.club || 'club'}-${index}`}>
                  {String(entry.club || 'Unknown club')} · {String(entry.years || 'N/A')} years ·{' '}
                  {String(entry.trophies ?? 0)} trophies
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
