import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  CareerSummary,
  StaffMember,
  StaffResponse,
  StaffOptimizationReport,
  StaffPerformanceResponse,
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUsersGear,
  faGaugeHigh,
  faUserTie,
  faUserDoctor,
  faChartLine,
  faLightbulb,
  faUserCheck,
  faExclamationTriangle,
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const StaffPage = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [optimization, setOptimization] = useState<StaffOptimizationReport | null>(null);
  const [performance, setPerformance] = useState<StaffPerformanceResponse | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const [staffRes, optRes, perfRes] = await Promise.all([
        api.get<StaffResponse>('/staff'),
        api.get<StaffOptimizationReport>('/staff/optimization').catch(() => ({ data: null })),
        api.get<StaffPerformanceResponse>('/staff/performance?periodDays=30').catch(() => ({ data: null })),
      ]);
      setStaff(staffRes.data.staff);
      setOptimization(optRes.data ?? null);
      setPerformance(perfRes.data ?? null);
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
    if (listRef.current) {
      gsap.from(listRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [staff.length]);

  const byDept = useMemo(() => {
    const groups = new Map<string, StaffMember[]>();
    for (const s of staff) {
      const dept = s.department || 'General';
      const arr = groups.get(dept) ?? [];
      arr.push(s);
      groups.set(dept, arr);
    }
    return Array.from(groups.entries());
  }, [staff]);

  const totalStaff = staff.length;
  const deptCount = byDept.length;
  /** Rating staff: 0–20 (overall CoachAttributes). Pour affichage % on utilise (rating/20)*100. */
  const avgRating =
    staff.length > 0
      ? staff.reduce((sum, s) => sum + (s.rating ?? 0), 0) / staff.length
      : null;
  const avgRatingPercent = avgRating != null ? (avgRating / 20) * 100 : 0;
  const staffQualityLabel =
    avgRating == null
      ? '—'
      : avgRating >= 16
        ? 'Elite backroom'
        : avgRating >= 14
          ? 'Strong staff'
          : 'Room to improve';

  const coachesCount = staff.filter((s) =>
    (s.department || '').toLowerCase().includes('coaching')
  ).length;
  const medicalCount = staff.filter((s) =>
    (s.department || '').toLowerCase().includes('medical')
  ).length;

  const starStaff = useMemo(
    () =>
      [...staff]
        .filter((s) => (s.rating ?? 0) > 0)
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
        .slice(0, 3),
    [staff]
  );

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock staff data.</div>
      </div>
    );
  }

  const isExpiringSoon = (dateStr?: string | null) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return false;
    const now = new Date();
    const diffMs = d.getTime() - now.getTime();
    const days = diffMs / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 365;
  };

  const expiringSoon = useMemo(
    () =>
      staff
        .filter((s) => isExpiringSoon(s.contractEnd))
        .sort((a, b) => {
          const da = a.contractEnd ? new Date(a.contractEnd).getTime() : Infinity;
          const db = b.contractEnd ? new Date(b.contractEnd).getTime() : Infinity;
          return da - db;
        })
        .slice(0, 4),
    [staff]
  );

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            Backroom staff
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faUsersGear} className="text-indigo-400" />
            Staff
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {totalStaff} staff members · {deptCount} departments
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          <div className="inline-flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">
              Avg rating
            </span>
            <span className="font-semibold">
              {avgRating != null ? avgRating.toFixed(1) : '-'}
            </span>
          </div>
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faUserTie} className="text-emerald-400" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Coaching
              </span>
              <span className="text-sm font-semibold">
                {coachesCount} staff
              </span>
            </div>
          </div>
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faUserDoctor} className="text-rose-400" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Medical
              </span>
              <span className="text-sm font-semibold">
                {medicalCount} staff
              </span>
            </div>
          </div>
          {avgRating != null && (
            <div className="inline-flex items-center gap-2">
              <FontAwesomeIcon icon={faGaugeHigh} className="text-sky-300" />
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  Staff quality
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400"
                      style={{
                        width: `${Math.max(8, Math.min(100, Math.round(avgRatingPercent)))}%`
                      }}
                    />
                  </div>
                  <span className="text-[0.65rem] text-slate-400">
                    {staffQualityLabel}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rapport d'optimisation StaffManager */}
      {optimization && (optimization.efficiency_score > 0 || optimization.recommendations.length > 0 || optimization.gaps_identified.length > 0) && (
        <div className="card border border-indigo-500/30 bg-slate-950/80">
          <h2 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
            <FontAwesomeIcon icon={faChartLine} className="text-indigo-400" />
            Staff optimization
          </h2>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400">Efficiency score</span>
                <span className="font-semibold text-slate-100">
                  {(optimization.efficiency_score * 100).toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500"
                  style={{ width: `${Math.min(100, optimization.efficiency_score * 100)}%` }}
                />
              </div>
              {optimization.budget_impact > 0 && (
                <p className="text-[0.75rem] text-slate-400 mt-1">
                  Staff cost: €{(optimization.budget_impact / 1000).toFixed(0)}k/year
                </p>
              )}
              {Object.keys(optimization.current_coverage).length > 0 && (
                <div className="mt-3">
                  <span className="text-[0.75rem] text-slate-400 block mb-1">Training coverage</span>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(optimization.current_coverage).map(([cat, val]) => (
                      <span
                        key={cat}
                        className="text-[0.7rem] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                        title={`${(val * 100).toFixed(0)}%`}
                      >
                        {cat} {(val * 100).toFixed(0)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div>
              {optimization.gaps_identified.length > 0 && (
                <div className="mb-2">
                  <span className="text-[0.75rem] text-amber-400 flex items-center gap-1">
                    <FontAwesomeIcon icon={faExclamationTriangle} />
                    Gaps: {optimization.gaps_identified.join(', ')}
                  </span>
                </div>
              )}
              {optimization.redundancies.length > 0 && (
                <div className="mb-2">
                  <span className="text-[0.75rem] text-slate-400">
                    Redundancies: {optimization.redundancies.map((r) => `${r.role} (+${r.excess})`).join(', ')}
                  </span>
                </div>
              )}
              {optimization.recommendations.length > 0 && (
                <div className="mt-2">
                  <span className="text-[0.75rem] text-slate-400 flex items-center gap-1 mb-1">
                    <FontAwesomeIcon icon={faLightbulb} className="text-amber-400" />
                    Recommendations
                  </span>
                  <ul className="list-disc list-inside text-[0.75rem] text-slate-300 space-y-0.5">
                    {optimization.recommendations.slice(0, 5).map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Performance individuelle (StaffManager.track_staff_performance) */}
      {performance && Object.keys(performance.performance).length > 0 && (
        <div className="card border border-emerald-500/20 bg-slate-950/80">
          <h2 className="text-sm font-semibold text-slate-200 mb-2 flex items-center gap-2">
            <FontAwesomeIcon icon={faUserCheck} className="text-emerald-400" />
            Staff performance (last 30 days)
          </h2>
          <div className="overflow-x-auto">
            <table className="table text-sm">
              <thead>
                <tr>
                  <th>Staff</th>
                  <th>Overall</th>
                  <th>Training</th>
                  <th>Development</th>
                  <th>Tactical</th>
                  <th>Budget eff.</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(performance.performance).map(([staffId, m]) => {
                  const member = staff.find((s) => s.id === staffId);
                  return (
                    <tr key={staffId}>
                      <td>{member?.name ?? staffId}</td>
                      <td>{(m.overall_performance * 100).toFixed(0)}%</td>
                      <td>{(m.training_contribution * 100).toFixed(0)}%</td>
                      <td>{(m.player_development_impact * 100).toFixed(0)}%</td>
                      <td>{(m.tactical_effectiveness * 100).toFixed(0)}%</td>
                      <td>{(m.budget_efficiency * 100).toFixed(0)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(starStaff.length > 0 || expiringSoon.length > 0) && (
        <div className="card">
          <h2 className="text-sm font-semibold text-slate-200 mb-2">
            Key staff & contract watchlist
          </h2>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            {starStaff.length > 0 && (
              <div>
                <p className="text-[0.75rem] text-slate-400 mb-2">
                  Highest-rated members of your backroom team.
                </p>
                <div className="space-y-1.5">
                  {starStaff.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-slate-700/70 bg-slate-900/80 px-3 py-1.5"
                    >
                      <div>
                        <div className="font-semibold text-slate-100">
                          {s.name}
                        </div>
                        <div className="text-[0.7rem] text-slate-400">
                          {s.role} · {s.department || 'General'}
                        </div>
                      </div>
                      <div className="text-right text-[0.75rem] text-slate-300">
                        <div>Rating</div>
                        <div className="font-semibold">{s.rating ?? '-'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {expiringSoon.length > 0 && (
              <div>
                <p className="text-[0.75rem] text-slate-400 mb-2">
                  Contracts expiring within the next 12 months.
                </p>
                <div className="space-y-1.5">
                  {expiringSoon.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-amber-500/50 bg-amber-500/5 px-3 py-1.5"
                    >
                      <div>
                        <div className="font-semibold text-slate-100">
                          {s.name}
                        </div>
                        <div className="text-[0.7rem] text-slate-400">
                          {s.role} · ends {s.contractEnd || '-'}
                        </div>
                      </div>
                      <span className="text-[0.65rem] px-1.5 py-0.5 rounded-full bg-amber-400/90 text-slate-950">
                        Renew?
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div ref={listRef} className="space-y-3">
        {byDept.map(([dept, list]) => (
          <div key={dept} className="card">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-slate-200">
                {dept}
              </h2>
              <span className="text-[0.7rem] text-slate-400">
                {list.length} staff
              </span>
            </div>
            <table className="table text-sm">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Nationality</th>
                  <th>Rating</th>
                  <th>Contract end</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.role}</td>
                    <td>{s.nationality || '-'}</td>
                    <td>{s.rating ?? '-'}</td>
                    <td>
                      {s.contractEnd || '-'}
                      {isExpiringSoon(s.contractEnd) && (
                        <span className="ml-1 text-[0.65rem] px-1.5 py-0.5 rounded-full bg-amber-400/80 text-slate-950">
                          Soon
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
};

