import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  AvailableBudgetResponse,
  BudgetDetailResponse,
  CareerSummary,
  FinanceHistoryPoint,
  FinanceOverviewResponse,
  FinancialHealthResponse,
  FinancialReport,
  ProjectionsResponse,
  RiskAssessmentResponse
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChartPie,
  faCoins,
  faGaugeHigh,
  faArrowTrendUp,
  faArrowTrendDown,
  faWallet,
  faChartLine,
  faExclamationTriangle,
  faListUl,
  faHeartPulse
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const FinancesPage = () => {
  const [overview, setOverview] = useState<FinanceOverviewResponse | null>(null);
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [history, setHistory] = useState<FinanceHistoryPoint[]>([]);
  const [availableBudget, setAvailableBudget] = useState<AvailableBudgetResponse | null>(null);
  const [projections, setProjections] = useState<ProjectionsResponse | null>(null);
  const [risk, setRisk] = useState<RiskAssessmentResponse | null>(null);
  const [budgetDetail, setBudgetDetail] = useState<BudgetDetailResponse | null>(null);
  const [health, setHealth] = useState<FinancialHealthResponse | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const [
        ovRes,
        repRes,
        historyRes,
        availRes,
        projRes,
        riskRes,
        detailRes,
        healthRes
      ] = await Promise.all([
        api.get<FinanceOverviewResponse>('/finances/overview'),
        api.get<FinancialReport>('/finances/report'),
        api.get<FinanceHistoryPoint[]>('/finances/history'),
        api.get<AvailableBudgetResponse>('/finances/available-budget'),
        api.get<ProjectionsResponse>('/finances/projections'),
        api.get<RiskAssessmentResponse>('/finances/risk'),
        api.get<BudgetDetailResponse>('/finances/budget-detail'),
        api.get<FinancialHealthResponse>('/finances/health')
      ]);
      setOverview(ovRes.data);
      setReport(repRes.data);
      setHistory(historyRes.data);
      setAvailableBudget(availRes.data);
      setProjections(projRes.data);
      setRisk(riskRes.data);
      setBudgetDetail(detailRes.data);
      setHealth(healthRes.data);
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
    if (reportRef.current) {
      gsap.from(reportRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [overview, report]);

  const netClass = report && report.netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400';

  const wageToRevenue = useMemo(() => {
    if (!overview || !report || !report.totalRevenue) return null;
    return (overview.monthlyWageBill * 12) / report.totalRevenue;
  }, [overview, report]);

  const liquidityMonths = useMemo(() => {
    if (!overview || !report) return null;
    const monthlyNet =
      (report.totalRevenue - report.totalExpense) / 12 || 0;
    if (monthlyNet <= 0) return null;
    return overview.currentBalance / monthlyNet;
  }, [overview, report]);

  const ffpRiskScore = useMemo(() => {
    if (!report) return 0;
    let score = 0;
    if (wageToRevenue != null) {
      if (wageToRevenue > 0.8) score += 0.5;
      else if (wageToRevenue > 0.6) score += 0.3;
      else if (wageToRevenue > 0.5) score += 0.1;
    }
    if (report.netBalance < 0) score += 0.3;
    if (liquidityMonths != null && liquidityMonths < 6) score += 0.2;
    return Math.max(0, Math.min(1, score));
  }, [report, wageToRevenue, liquidityMonths]);

  const balanceSeries = useMemo(() => {
    if (!history.length) return [];
    return history.map((h) => ({ month: h.month, value: h.balance }));
  }, [history]);

  const balanceChart = useMemo(() => {
    if (!balanceSeries.length) return null;
    const values = balanceSeries.map((p) => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = Math.max(1, (max - min) * 0.1);
    const rangeMin = min - padding;
    const rangeMax = max + padding;
    const width = 260;
    const height = 80;
    const points = balanceSeries.map((p, idx) => {
      const x = (idx / Math.max(1, balanceSeries.length - 1)) * width;
      const y = height - ((p.value - rangeMin) / (rangeMax - rangeMin)) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return { points: points.join(' '), min, max };
  }, [balanceSeries]);

  const wageBreakdown = useMemo(() => {
    if (!overview) return { Total: 0 };
    if (overview.wageBillByPosition && Object.keys(overview.wageBillByPosition).length) {
      return overview.wageBillByPosition;
    }
    return { Total: overview.monthlyWageBill };
  }, [overview]);

  const ffpRiskLabel =
    ffpRiskScore < 0.33 ? 'Low risk – healthy finances' : ffpRiskScore < 0.66 ? 'Medium risk – monitor closely' : 'High risk – at risk of sanctions';

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock finance data.</div>
      </div>
    );
  }

  if (!overview || !report) return <div className="page">Loading finances...</div>;

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            Club finances
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faCoins} className="text-amber-300" />
            Finances
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Season {report.season} · FFP status: {overview.ffpStatus} ·{' '}
            {report.ffpCompliant ? 'Compliant' : 'At risk'}
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          <div className="inline-flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">
              Current balance
            </span>
            <span className="font-semibold">
              €{overview.currentBalance.toLocaleString()}
            </span>
          </div>
          <div className="inline-flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-slate-400">
              Transfer budget
            </span>
            <span className="font-semibold">
              €{overview.transferBudget.toLocaleString()}
            </span>
          </div>
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon
              icon={report.netBalance >= 0 ? faArrowTrendUp : faArrowTrendDown}
              className={report.netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}
            />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Net balance
              </span>
              <span className={`text-sm font-semibold ${netClass}`}>
                €{report.netBalance.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faGaugeHigh} className="text-sky-300" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                FFP risk barometer
              </span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                    style={{ width: `${Math.round(ffpRiskScore * 100)}%` }}
                  />
                </div>
                <span className="text-[0.65rem] text-slate-400">{ffpRiskLabel}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div ref={reportRef} className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2>Overview</h2>
          <p className="text-sm text-slate-300 mt-1">
            Snapshot of the club&apos;s current financial position.
          </p>
          <div className="mt-2 space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span>Balance</span>
              <span>€{overview.currentBalance.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Monthly wage bill</span>
              <span>€{overview.monthlyWageBill.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Transfer budget</span>
              <span>€{overview.transferBudget.toLocaleString()}</span>
            </div>
          </div>
          {wageToRevenue != null && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Wages / revenue</span>
                <span>{Math.round(wageToRevenue * 100)}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500`}
                  style={{
                    width: `${Math.max(
                      5,
                      Math.min(100, Math.round(wageToRevenue * 100))
                    )}%`
                  }}
                />
              </div>
              <p className="mt-1 text-[0.75rem] text-slate-500">
                Aim to keep wages under ~60% of revenue for long-term stability.
              </p>
            </div>
          )}
          {liquidityMonths != null && (
            <div className="mt-3 text-xs text-slate-300">
              <span className="text-slate-400">Runway:</span>{' '}
              <span className="font-semibold">
                {liquidityMonths.toFixed(1)} months
              </span>{' '}
              at current net income level.
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faChartPie} className="text-sky-300" />
            Season report {report.season}
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            High-level breakdown of this season&apos;s revenues and expenses.
          </p>
          <div className="mt-2 space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span>Total revenue</span>
              <span>€{report.totalRevenue.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Total expense</span>
              <span>€{report.totalExpense.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Net balance</span>
              <span className={netClass}>
                €{report.netBalance.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="relative w-24 h-24">
              <svg viewBox="0 0 36 36" className="w-24 h-24">
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke="#1f2937"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="3"
                  strokeDasharray={`${Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round(
                        (report.totalRevenue /
                          (report.totalRevenue + report.totalExpense || 1)) *
                          100
                      )
                    )
                  )} 100`}
                  strokeDashoffset="25"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="text-xs text-slate-300 space-y-1">
              <div>
                <span className="text-slate-400">Revenue share:</span>{' '}
                <span className="font-semibold">
                  {Math.round(
                    (report.totalRevenue /
                      (report.totalRevenue + report.totalExpense || 1)) *
                      100
                  )}
                  %
                </span>
              </div>
              <div>
                <span className="text-slate-400">Expenses share:</span>{' '}
                <span className="font-semibold">
                  {Math.round(
                    (report.totalExpense /
                      (report.totalRevenue + report.totalExpense || 1)) *
                      100
                  )}
                  %
                </span>
              </div>
              <div>
                <span className="text-slate-400">FFP compliant:</span>{' '}
                <span className="font-semibold">
                  {report.ffpCompliant ? 'Yes' : 'No'}
                </span>
                {!report.ffpCompliant && (
                  <span className="ml-1 text-[0.65rem] px-1.5 py-0.5 rounded-full bg-rose-500/80 text-slate-950">
                    Warning
                  </span>
                )}
              </div>
              <p className="mt-1 text-[0.7rem] text-slate-500">
                Keep positive net balance and wages under control to stay within FFP limits.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2>Balance history</h2>
          <p className="text-sm text-slate-300 mt-1">
            Monthly balance trend to track financial momentum.
          </p>
          {balanceChart ? (
            <div className="mt-3">
              <svg viewBox="0 0 260 80" className="w-full h-24">
                <polyline
                  fill="none"
                  stroke="url(#balanceGradient)"
                  strokeWidth="2"
                  points={balanceChart.points}
                />
                <defs>
                  <linearGradient id="balanceGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="mt-2 flex items-center justify-between text-[0.7rem] text-slate-400">
                <span>Min €{Math.round(balanceChart.min).toLocaleString()}</span>
                <span>Max €{Math.round(balanceChart.max).toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400 mt-2">No historical data available yet.</p>
          )}
        </div>

        <div className="card">
          <h2>Wage bill by position</h2>
          <p className="text-sm text-slate-300 mt-1">
            Snapshot of current wage commitments across the squad.
          </p>
          <div className="mt-3 space-y-2 text-xs">
            {Object.entries(wageBreakdown).map(([label, value]) => (
              <div key={label}>
                <div className="flex items-center justify-between text-[0.7rem] text-slate-400">
                  <span>{label}</span>
                  <span>€{Math.round(value).toLocaleString()}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-300 via-emerald-400 to-sky-400"
                    style={{
                      width: `${Math.max(
                        4,
                        Math.min(100, (value / Math.max(1, overview.monthlyWageBill)) * 100)
                      )}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Available budget & projections */}
      <div className="grid md:grid-cols-2 gap-4">
        {availableBudget && (
          <div className="card">
            <h2 className="flex items-center gap-2">
              <FontAwesomeIcon icon={faWallet} className="text-amber-300" />
              Available budget
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Spendable amounts by category after reserves.
            </p>
            <div className="mt-2 space-y-1 text-sm">
              <div className="flex items-center justify-between">
                <span>Safe spending</span>
                <span className="font-semibold text-emerald-400">
                  €{availableBudget.safeSpending.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Transfer available</span>
                <span>€{availableBudget.transferAvailable.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Wage available</span>
                <span>€{availableBudget.wageAvailable.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Infrastructure available</span>
                <span>€{availableBudget.infrastructureAvailable.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Reserve required</span>
                <span>€{availableBudget.reserveRequired.toLocaleString()}</span>
              </div>
              {availableBudget.uncommittedFunds != null && (
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Uncommitted funds</span>
                  <span>€{availableBudget.uncommittedFunds.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        )}
        {projections && (
          <div className="card">
            <h2 className="flex items-center gap-2">
              <FontAwesomeIcon icon={faChartLine} className="text-sky-300" />
              Financial projections (1 year)
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Projected revenue, expense and balance over the horizon.
            </p>
            <div className="mt-2 space-y-1 text-sm">
              <div className="flex items-center justify-between">
                <span>Projected revenue</span>
                <span className="text-emerald-400">
                  €{projections.totalProjectedRevenue.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Projected expense</span>
                <span className="text-rose-400">
                  €{projections.totalProjectedExpense.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Projected net balance</span>
                <span className={projections.projectedNetBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  €{projections.projectedNetBalance.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between font-semibold">
                <span>Projected final balance</span>
                <span className={projections.projectedFinalBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  €{projections.projectedFinalBalance.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Risk assessment */}
      {risk && (risk.recommendations.length > 0 || Object.keys(risk.riskFactors).length > 0 || risk.riskScore > 0) && (
        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faExclamationTriangle} className="text-amber-400" />
            Financial risk assessment
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Risk level: <span className="font-semibold capitalize">{risk.riskLevel}</span>
            {' · '}
            Score: {(risk.riskScore * 100).toFixed(0)}%
          </p>
          <div className="mt-2 w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all ${
                risk.riskLevel === 'critical' ? 'bg-rose-500' :
                risk.riskLevel === 'high' ? 'bg-amber-500' :
                risk.riskLevel === 'medium' ? 'bg-amber-300' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.round(risk.riskScore * 100)}%` }}
            />
          </div>
          {Object.keys(risk.riskFactors).length > 0 && (
            <div className="mt-3">
              <div className="text-xs uppercase tracking-wide text-slate-400 mb-1">Risk factors</div>
              <ul className="text-sm text-slate-300 space-y-0.5">
                {Object.entries(risk.riskFactors)
                  .filter(([, v]) => v)
                  .map(([key]) => (
                    <li key={key} className="capitalize">
                      {key.replace(/_/g, ' ')}
                    </li>
                  ))}
              </ul>
            </div>
          )}
          {risk.recommendations.length > 0 && (
            <div className="mt-3">
              <div className="text-xs uppercase tracking-wide text-slate-400 mb-1">Recommendations</div>
              <ul className="text-sm text-slate-300 space-y-1 list-disc list-inside">
                {risk.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Budget detail: revenues & expenses by type */}
      {budgetDetail && (Object.keys(budgetDetail.revenuesByType).length > 0 || Object.keys(budgetDetail.expensesByType).length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="card">
            <h2 className="flex items-center gap-2">
              <FontAwesomeIcon icon={faListUl} className="text-emerald-400" />
              Revenues by type
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Season {budgetDetail.season} revenue breakdown.
            </p>
            <div className="mt-2 space-y-1 text-sm">
              {Object.entries(budgetDetail.revenuesByType).map(([type, amount]) => (
                <div key={type} className="flex items-center justify-between">
                  <span className="capitalize">{type.replace(/_/g, ' ')}</span>
                  <span className="text-emerald-400">€{amount.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex items-center justify-between font-semibold pt-1 border-t border-slate-700">
                <span>Total revenue</span>
                <span>€{budgetDetail.totalRevenue.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <div className="card">
            <h2 className="flex items-center gap-2">
              <FontAwesomeIcon icon={faListUl} className="text-rose-400" />
              Expenses by type
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Season {budgetDetail.season} expense breakdown.
            </p>
            <div className="mt-2 space-y-1 text-sm">
              {Object.entries(budgetDetail.expensesByType).map(([type, amount]) => (
                <div key={type} className="flex items-center justify-between">
                  <span className="capitalize">{type.replace(/_/g, ' ')}</span>
                  <span className="text-rose-400">€{amount.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex items-center justify-between font-semibold pt-1 border-t border-slate-700">
                <span>Total expense</span>
                <span>€{budgetDetail.totalExpense.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Health indicators */}
      {health && (
        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faHeartPulse} className="text-rose-300" />
            Financial health indicators
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Debt ratio, wage/revenue, FFP and health score.
          </p>
          <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-xs text-slate-400">Debt ratio</div>
              <div className="font-semibold">{(health.debtRatio * 100).toFixed(1)}%</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-xs text-slate-400">Wage / revenue</div>
              <div className="font-semibold">{(health.wageToRevenueRatio * 100).toFixed(0)}%</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-xs text-slate-400">FFP compliance</div>
              <div className={`font-semibold ${health.ffpCompliance ? 'text-emerald-400' : 'text-rose-400'}`}>
                {health.ffpCompliance ? 'Yes' : 'No'}
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-xs text-slate-400">Health score</div>
              <div className="font-semibold">{(health.financialHealthScore * 100).toFixed(0)}%</div>
            </div>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Risk level: <span className="capitalize font-medium text-slate-300">{health.riskLevel}</span>
            {health.transferBudgetUtilization !== 0 && (
              <> · Transfer budget utilization: {(health.transferBudgetUtilization * 100).toFixed(0)}%</>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

