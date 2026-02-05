import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  CareerSummary,
  MarketPlayerEntry,
  MarketPlayersResponse,
  PlayerCardResponse,
  PlayerIssue,
  SquadAnalyticsResponse,
  SquadEmotionStateResponse,
  SquadPlayer,
  SquadResponse,
  TransferHistoryResponse,
  TransferProposalRequest,
  TransferResult,
  TransferSummary,
  ScoutReportResponse,
  TransferWindowStatusResponse,
  ExpiringContractsResponse,
  SellPlayerRequest
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRightArrowLeft,
  faFilter,
  faMoneyBillTrendUp,
  faHandshake,
  faBinoculars,
  faClock,
  faUserPlus,
  faCircleCheck,
  faCircleXmark,
  faCoins,
  faArrowRightFromBracket,
  faChevronLeft,
  faMagnifyingGlass,
  faChartLine,
  faUsers,
  faEuroSign,
  faCalendar,
  faExclamationTriangle,
  faFunnelDollar,
  faTrophy,
  faShield,
  faUserCheck,
  faUserXmark
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const TransfersPage = () => {
  const [transfers, setTransfers] = useState<TransferSummary[]>([]);
  const [squadEmotions, setSquadEmotions] = useState<SquadEmotionStateResponse | null>(null);
  const [issues, setIssues] = useState<PlayerIssue[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [proposal, setProposal] = useState<TransferProposalRequest>({
    playerId: '',
    sellingClubId: '',
    buyingClubId: '',
    transferType: 'permanent',
    proposedFee: 0,
    proposedContract: {
      salary: 0,
      durationYears: 3,
      bonuses: {},
      releaseClause: undefined,
      signingBonus: 0
    }
  });
  const [proposalResult, setProposalResult] = useState<TransferResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastNewTransferId, setLastNewTransferId] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const [windowStatus, setWindowStatus] = useState<TransferWindowStatusResponse | null>(null);
  const [expiringContracts, setExpiringContracts] = useState<ExpiringContractsResponse | null>(null);
  const [scoutReport, setScoutReport] = useState<ScoutReportResponse | null>(null);
  const [scoutLoading, setScoutLoading] = useState(false);
  const [squadAnalytics, setSquadAnalytics] = useState<SquadAnalyticsResponse | null>(null);
  const [squadPlayers, setSquadPlayers] = useState<SquadPlayer[]>([]);
  const [sellPlayerId, setSellPlayerId] = useState<string | null>(null);
  const [sellAskingPrice, setSellAskingPrice] = useState<string>('');
  const [sellSubmitting, setSellSubmitting] = useState(false);
  const [sellResult, setSellResult] = useState<TransferResult | null>(null);
  const [activeTab, setActiveTab] = useState<'market' | 'history' | 'sell'>('market');
  const [marketPlayers, setMarketPlayers] = useState<MarketPlayerEntry[]>([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketFilters, setMarketFilters] = useState({
    ageMin: '' as string | number,
    ageMax: '' as string | number,
    position: '',
    minOverall: '' as string | number,
    maxOverall: '' as string | number
  });
  const [selectedMarketPlayerId, setSelectedMarketPlayerId] = useState<string | null>(null);
  const [playerCard, setPlayerCard] = useState<PlayerCardResponse | null>(null);
  const [playerCardLoading, setPlayerCardLoading] = useState(false);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const marketRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HTMLDivElement | null>(null);
  const proposalFormRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      
      const [historyRes, windowRes, expiringRes, analyticsRes, squadRes] = await Promise.all([
        api.get<TransferHistoryResponse>('/transfers/history'),
        api.get<TransferWindowStatusResponse>('/transfers/window-status').catch(() => ({ data: { open: false } })),
        api.get<ExpiringContractsResponse>('/contracts/expiring').catch(() => ({ data: { items: [] } })),
        api.get<SquadAnalyticsResponse>('/squad/analytics').catch(() => ({ data: null })),
        api.get<SquadResponse>('/squad').catch(() => ({ data: { players: [] } }))
      ]);
      
      setTransfers(historyRes.data.transfers);
      setWindowStatus(windowRes.data);
      setExpiringContracts(expiringRes.data);
      setSquadAnalytics(analyticsRes.data ?? null);
      setSquadPlayers(squadRes.data?.players ?? []);
    };
    load().catch(console.error);
  }, []);

  useEffect(() => {
    const load = async () => {
      const [emotionsRes, issuesRes] = await Promise.all([
        api.get<SquadEmotionStateResponse>('/squad/emotions'),
        api.get<PlayerIssue[]>('/squad/issues')
      ]);
      setSquadEmotions(emotionsRes.data);
      setIssues(issuesRes.data);
    };
    load().catch(console.error);
  }, []);

  useEffect(() => {
    // Pré-remplir depuis query params (playerId, sellingClubId) si présents
    const params = new URLSearchParams(window.location.search);
    const playerId = params.get('playerId');
    const sellingClubId = params.get('sellingClubId');
    if (playerId || sellingClubId) {
      setProposal((p) => ({
        ...p,
        playerId: playerId || p.playerId,
        sellingClubId: sellingClubId || p.sellingClubId
      }));
      setActiveTab('market');
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'market' || !hasCareer) return;
    const params: Record<string, string | number> = { limit: 100 };
    if (marketFilters.ageMin !== '' && marketFilters.ageMin !== undefined) params.age_min = Number(marketFilters.ageMin);
    if (marketFilters.ageMax !== '' && marketFilters.ageMax !== undefined) params.age_max = Number(marketFilters.ageMax);
    if (marketFilters.position) params.position = marketFilters.position;
    if (marketFilters.minOverall !== '' && marketFilters.minOverall !== undefined) params.min_overall = Number(marketFilters.minOverall);
    if (marketFilters.maxOverall !== '' && marketFilters.maxOverall !== undefined) params.max_overall = Number(marketFilters.maxOverall);
    setMarketLoading(true);
    api.get<MarketPlayersResponse>('/transfers/market-players', { params })
      .then((res) => setMarketPlayers(res.data.players))
      .catch(() => setMarketPlayers([]))
      .finally(() => setMarketLoading(false));
  }, [activeTab, hasCareer, marketFilters.ageMin, marketFilters.ageMax, marketFilters.position, marketFilters.minOverall, marketFilters.maxOverall]);

  useEffect(() => {
    if (!selectedMarketPlayerId) {
      setPlayerCard(null);
      return;
    }
    setPlayerCardLoading(true);
    setPlayerCard(null);
    api.get<PlayerCardResponse>(`/players/${selectedMarketPlayerId}/card`)
      .then((res) => setPlayerCard(res.data))
      .catch(() => setPlayerCard(null))
      .finally(() => setPlayerCardLoading(false));
  }, [selectedMarketPlayerId]);

  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current, {
        opacity: 0,
        y: -20,
        duration: 0.6,
        ease: 'power3.out'
      });
    }
  }, []);

  useEffect(() => {
    if (marketRef.current) {
      gsap.from(marketRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.4,
        ease: 'power2.out'
      });
    }
  }, [activeTab === 'market']);

  useEffect(() => {
    if (historyRef.current) {
      gsap.from(historyRef.current.querySelectorAll('tbody tr'), {
        opacity: 0,
        y: 10,
        stagger: 0.02,
        duration: 0.3,
        ease: 'power2.out'
      });
    }
  }, [activeTab === 'history']);

  const grouped = useMemo(() => {
    const groups = new Map<string, TransferSummary[]>();
    for (const t of transfers) {
      if (typeFilter !== 'all' && t.type !== typeFilter) continue;
      if (statusFilter !== 'all' && t.status !== statusFilter) continue;
      const season = new Date(t.date).getFullYear().toString();
      const arr = groups.get(season) ?? [];
      arr.push(t);
      groups.set(season, arr);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => Number(b) - Number(a));
  }, [transfers, typeFilter, statusFilter]);

  const acceptanceScore = useMemo(() => {
    let score = 0.2;
    if (proposal.proposedFee > 0) score += 0.2;
    if (proposal.proposedContract.salary > 0) score += 0.2;
    if (
      proposal.proposedContract.durationYears >= 2 &&
      proposal.proposedContract.durationYears <= 4
    ) {
      score += 0.2;
    }
    if (
      proposal.proposedContract.releaseClause &&
      proposal.proposedContract.releaseClause > proposal.proposedFee
    ) {
      score += 0.1;
    }
    return Math.max(0, Math.min(1, score));
  }, [proposal]);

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

  const veryUnhappyPlayers = useMemo(() => {
    const players = squadEmotions?.players ?? [];
    return players.filter((p) => p.emotionTag === 'very_unhappy');
  }, [squadEmotions]);

  const transferStats = useMemo(() => {
    const total = transfers.length;
    const completed = transfers.filter(t => t.status === 'completed').length;
    const incoming = transfers.filter(t => t.toClubId === 'current').length;
    const outgoing = transfers.filter(t => t.fromClubId === 'current').length;
    const totalValue = transfers.reduce((sum, t) => sum + t.fee, 0);
    
    return { total, completed, incoming, outgoing, totalValue };
  }, [transfers]);

  const fetchScoutReport = async () => {
    if (!proposal.playerId.trim()) return;
    setScoutLoading(true);
    setScoutReport(null);
    try {
      const res = await api.get<ScoutReportResponse>('/transfers/scout-report', {
        params: { player_id: proposal.playerId.trim() }
      });
      setScoutReport(res.data);
    } catch {
      setScoutReport(null);
    } finally {
      setScoutLoading(false);
    }
  };

  const handleTabChange = (tab: 'market' | 'history' | 'sell') => {
    setActiveTab(tab);
    if (tab === 'market' && marketRef.current) {
      gsap.fromTo(marketRef.current, 
        { opacity: 0, y: 10 }, 
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  };

  if (hasCareer === false) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-slate-800/50 flex items-center justify-center">
            <FontAwesomeIcon icon={faArrowRightArrowLeft} className="text-4xl text-slate-600" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">No Career Started</h2>
          <p className="text-slate-400 mb-8 max-w-md mx-auto">
            Start a career to access the transfer market, scout players, and manage your squad transfers.
          </p>
          <button
            onClick={() => window.location.href = '/career'}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-600 hover:to-cyan-700 text-white font-semibold transition-all duration-300"
          >
            Start Career
            <FontAwesomeIcon icon={faChevronLeft} className="rotate-180" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div
        ref={headerRef}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 mb-8 shadow-2xl"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-cyan-500/5 to-blue-500/5" />
        <div className="relative p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center">
                  <FontAwesomeIcon icon={faArrowRightArrowLeft} className="text-white text-xl" />
                </div>
                <div>
                  <div className="text-sm uppercase tracking-widest text-slate-400 font-medium">
                    Transfer Market
                  </div>
                  <h1 className="text-3xl md:text-4xl font-bold text-white mt-1">
                    Transfers & Contracts
                  </h1>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-4 mt-4">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                  <span>{transferStats.total} Total Deals</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <FontAwesomeIcon icon={faEuroSign} className="text-amber-400" />
                  <span>€{transferStats.totalValue.toLocaleString()} Total Value</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <FontAwesomeIcon icon={faUsers} className="text-purple-400" />
                  <span>{transferStats.incoming} In / {transferStats.outgoing} Out</span>
                </div>
                {windowStatus && (
                  <div className={`flex items-center gap-2 text-sm ${windowStatus.open ? 'text-emerald-400' : 'text-amber-400'}`}>
                    <FontAwesomeIcon icon={windowStatus.open ? faCircleCheck : faCircleXmark} />
                    <span>Window {windowStatus.open ? 'Open' : 'Closed'}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Transfer Stats */}
            <div className="grid grid-cols-2 gap-4 min-w-[280px]">
              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                <div className="flex items-center gap-2 mb-2">
                  <FontAwesomeIcon icon={faUserCheck} className="text-emerald-400" />
                  <span className="text-sm text-slate-400">Incoming</span>
                </div>
                <div className="text-2xl font-bold text-emerald-300">{transferStats.incoming}</div>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                <div className="flex items-center gap-2 mb-2">
                  <FontAwesomeIcon icon={faUserXmark} className="text-rose-400" />
                  <span className="text-sm text-slate-400">Outgoing</span>
                </div>
                <div className="text-2xl font-bold text-rose-300">{transferStats.outgoing}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 mb-6">
        <button
          onClick={() => handleTabChange('market')}
          className={`px-6 py-3 font-medium transition-all duration-300 border-b-2 ${activeTab === 'market' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
        >
          <FontAwesomeIcon icon={faMagnifyingGlass} className="mr-2" />
          Market
        </button>
        <button
          onClick={() => handleTabChange('history')}
          className={`px-6 py-3 font-medium transition-all duration-300 border-b-2 ${activeTab === 'history' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
        >
          <FontAwesomeIcon icon={faChartLine} className="mr-2" />
          History ({transfers.length})
        </button>
        <button
          onClick={() => handleTabChange('sell')}
          className={`px-6 py-3 font-medium transition-all duration-300 border-b-2 ${activeTab === 'sell' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
        >
          <FontAwesomeIcon icon={faCoins} className="mr-2" />
          Sell Players
        </button>
      </div>

      {/* Market Tab */}
      {activeTab === 'market' && (
        <div ref={marketRef} className="space-y-6">
          {/* Alerts & Warnings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {squadAnalytics?.needs && squadAnalytics.needs.length > 0 && (
              <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-5 border border-amber-500/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <FontAwesomeIcon icon={faUserPlus} className="text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Recruitment Priorities</h3>
                    <p className="text-xs text-slate-400">Positions to strengthen</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {squadAnalytics.needs.slice(0, 3).map((n, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="text-sm text-slate-300">{n.position}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">
                          {n.current_cover}/{n.required_cover}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          n.priority === 'critical' ? 'bg-rose-500/20 text-rose-300' :
                          n.priority === 'high' ? 'bg-amber-500/20 text-amber-300' :
                          'bg-slate-700 text-slate-300'
                        }`}>
                          {n.priority}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {veryUnhappyPlayers.length > 0 && (
              <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-5 border border-rose-500/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-rose-500/20 flex items-center justify-center">
                    <FontAwesomeIcon icon={faExclamationTriangle} className="text-rose-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Squad Tension</h3>
                    <p className="text-xs text-slate-400">Unhappy players</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {veryUnhappyPlayers.slice(0, 3).map((p) => (
                    <div key={p.playerId} className="text-sm text-rose-300">
                      {p.name}
                      <div className="text-xs text-rose-400/70">
                        {issueMap.get(p.playerId)?.message || 'Frustrated by situation'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {expiringContracts && expiringContracts.items.length > 0 && (
              <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-5 border border-slate-700/50">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                    <FontAwesomeIcon icon={faClock} className="text-slate-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Expiring Contracts</h3>
                    <p className="text-xs text-slate-400">Renew or replace</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {expiringContracts.items.slice(0, 3).map((c) => (
                    <div key={c.playerId} className="flex items-center justify-between">
                      <span className="text-sm text-slate-300 truncate">{c.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">{c.daysRemaining}d</span>
                        <span className="text-xs text-amber-400">€{Math.round(c.currentSalary ?? 0).toLocaleString()}/wk</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Browse transfer market: filters + list + detail */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-800">
              <p className="text-sm text-slate-400 mb-4">
                Use the filters below to find players by age, position or ability. Click a player in the list for a full profile (qualities, stats, history). Use <strong className="text-slate-300">Make offer</strong> on a row or in the profile to start a transfer — no need to enter a player ID.
              </p>
              <div className="flex items-center gap-3 mb-4">
                <FontAwesomeIcon icon={faFilter} className="text-sky-400" />
                <h3 className="font-semibold text-white">Filters</h3>
              </div>
              <div className="flex flex-wrap gap-4 items-end">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-slate-400">Age min</label>
                  <input
                    type="number"
                    min={16}
                    max={45}
                    placeholder="16"
                    className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                    value={marketFilters.ageMin === '' ? '' : marketFilters.ageMin}
                    onChange={(e) => setMarketFilters((f) => ({ ...f, ageMin: e.target.value === '' ? '' : e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-slate-400">Age max</label>
                  <input
                    type="number"
                    min={16}
                    max={45}
                    placeholder="45"
                    className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                    value={marketFilters.ageMax === '' ? '' : marketFilters.ageMax}
                    onChange={(e) => setMarketFilters((f) => ({ ...f, ageMax: e.target.value === '' ? '' : e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-slate-400">Position</label>
                  <select
                    title='mm'
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-sky-500 min-w-[100px]"
                    value={marketFilters.position}
                    onChange={(e) => setMarketFilters((f) => ({ ...f, position: e.target.value }))}
                  >
                    <option value="">All</option>
                    <option value="GK">GK</option>
                    <option value="CB">CB</option>
                    <option value="LB">LB</option>
                    <option value="RB">RB</option>
                    <option value="DM">DM</option>
                    <option value="CM">CM</option>
                    <option value="AM">AM</option>
                    <option value="LW">LW</option>
                    <option value="RW">RW</option>
                    <option value="ST">ST</option>
                    <option value="CF">CF</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-slate-400">Overall min</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    placeholder="1"
                    className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                    value={marketFilters.minOverall === '' ? '' : marketFilters.minOverall}
                    onChange={(e) => setMarketFilters((f) => ({ ...f, minOverall: e.target.value === '' ? '' : e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-slate-400">Overall max</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    placeholder="99"
                    className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-white text-sm focus:outline-none focus:border-sky-500"
                    value={marketFilters.maxOverall === '' ? '' : marketFilters.maxOverall}
                    onChange={(e) => setMarketFilters((f) => ({ ...f, maxOverall: e.target.value === '' ? '' : e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              {marketLoading ? (
                <div className="p-8 text-center text-slate-400">Loading market...</div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800 text-left text-xs uppercase text-slate-400">
                      <th className="p-3 font-medium">Name</th>
                      <th className="p-3 font-medium">Age</th>
                      <th className="p-3 font-medium">Pos</th>
                      <th className="p-3 font-medium">Ovr</th>
                      <th className="p-3 font-medium">Pot</th>
                      <th className="p-3 font-medium">Value</th>
                      <th className="p-3 font-medium">Club / Status</th>
                      <th className="p-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marketPlayers.map((entry) => (
                      <tr
                        key={entry.playerId}
                        className={`border-b border-slate-800/80 hover:bg-slate-800/50 cursor-pointer transition-colors ${selectedMarketPlayerId === entry.playerId ? 'bg-sky-500/10' : ''}`}
                        onClick={() => setSelectedMarketPlayerId((id) => (id === entry.playerId ? null : entry.playerId))}
                      >
                        <td className="p-3 font-medium text-white">{entry.name}</td>
                        <td className="p-3 text-slate-300">{entry.age}</td>
                        <td className="p-3 text-slate-300">{entry.position}</td>
                        <td className="p-3 text-emerald-400 font-semibold">{entry.overall}</td>
                        <td className="p-3 text-cyan-400">{entry.potential}</td>
                        <td className="p-3 text-amber-400">€{(entry.valueEstimate || 0).toLocaleString()}</td>
                        <td className="p-3 text-slate-400">{entry.status === 'free_agent' ? 'Free agent' : (entry.clubName || entry.clubId || '—')}</td>
                        <td className="p-3" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="text-sm px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 hover:bg-emerald-500/30"
                            onClick={() => {
                              setProposal((p) => ({
                                ...p,
                                playerId: entry.playerId,
                                sellingClubId: entry.status === 'free_agent' ? '' : (entry.clubId ?? '')
                              }));
                              setSelectedMarketPlayerId(null);
                              setPlayerCard(null);
                              proposalFormRef.current?.scrollIntoView({ behavior: 'smooth' });
                            }}
                          >
                            Make offer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {!marketLoading && marketPlayers.length === 0 && (
                <div className="p-8 text-center text-slate-500">No players on the market matching filters.</div>
              )}
            </div>
          </div>

          {/* Player detail panel (when a row is selected) */}
          {selectedMarketPlayerId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setSelectedMarketPlayerId(null)}>
              <div
                className="bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6 border-b border-slate-700 flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">Player profile</h3>
                  <button
                    type="button"
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                    onClick={() => setSelectedMarketPlayerId(null)}
                    aria-label="Close"
                  >
                    <FontAwesomeIcon icon={faCircleXmark} className="text-xl" />
                  </button>
                </div>
                <div className="p-6">
                  {playerCardLoading && <div className="text-slate-400 py-8 text-center">Loading...</div>}
                  {!playerCardLoading && playerCard && (
                    <div className="space-y-6">
                      <div className="flex flex-wrap gap-4 items-center">
                        <div>
                          <div className="text-2xl font-bold text-white">{playerCard.name}</div>
                          <div className="text-slate-400">{playerCard.position} · {playerCard.age} yrs · {playerCard.nationality}</div>
                        </div>
                        <div className="flex gap-4">
                          <div className="bg-slate-800 rounded-xl px-4 py-2 text-center">
                            <div className="text-xs text-slate-400">Overall</div>
                            <div className="text-xl font-bold text-emerald-400">{playerCard.overall}</div>
                          </div>
                          <div className="bg-slate-800 rounded-xl px-4 py-2 text-center">
                            <div className="text-xs text-slate-400">Potential</div>
                            <div className="text-xl font-bold text-cyan-400">{playerCard.potential}</div>
                          </div>
                        </div>
                      </div>
                      {playerCard.contract && (
                        <div className="rounded-xl bg-slate-800/50 p-4">
                          <div className="text-sm font-medium text-slate-300 mb-2">Contract</div>
                          <div className="text-sm text-slate-400">
                            €{playerCard.contract.weeklySalary?.toLocaleString()}/wk · until {playerCard.contract.contractEnd ?? '—'}
                          </div>
                        </div>
                      )}
                      {playerCard.traits && playerCard.traits.length > 0 && (
                        <div className="rounded-xl bg-slate-800/50 p-4">
                          <div className="text-sm font-medium text-slate-300 mb-2">Traits</div>
                          <div className="flex flex-wrap gap-2">
                            {playerCard.traits.map((t) => (
                              <span key={t.id} className="text-xs px-2 py-1 rounded-full bg-slate-700 text-slate-300">{t.name}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {playerCard.careerStats && Object.keys(playerCard.careerStats).length > 0 && (
                        <div className="rounded-xl bg-slate-800/50 p-4">
                          <div className="text-sm font-medium text-slate-300 mb-2">Career stats</div>
                          <div className="grid grid-cols-3 gap-2 text-sm text-slate-400">
                            {Object.entries(playerCard.careerStats).map(([k, v]) => (
                              <span key={k}>{k.replace(/_/g, ' ')}: {String(v)}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {playerCard.attributes && Object.keys(playerCard.attributes).length > 0 && (
                        <div className="rounded-xl bg-slate-800/50 p-4">
                          <div className="text-sm font-medium text-slate-300 mb-2">Attributes</div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                            {Object.entries(playerCard.attributes).map(([cat, vals]) => (
                              <div key={cat}>
                                <div className="text-slate-500 uppercase text-xs">{String(cat)}</div>
                                <div className="text-slate-300">
                                  {typeof vals === 'object' && vals !== null
                                    ? Object.entries(vals as Record<string, number>).slice(0, 4).map(([name, num]) => `${name}: ${num}`).join(', ')
                                    : String(vals)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="rounded-xl bg-slate-800/50 p-4 border border-emerald-500/30">
                        <div className="text-sm font-medium text-slate-300 mb-2">Transfer options</div>
                        <p className="text-sm text-slate-400 mb-3">
                          To make an offer for this player, click <strong className="text-emerald-300">Make offer</strong> below. The proposal form will be filled with this player&apos;s ID and club — you can then set fee and contract terms.
                        </p>
                        <div className="flex gap-3">
                        <button
                          type="button"
                          className="flex-1 px-4 py-3 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30 font-medium"
                          onClick={() => {
                            const entry = marketPlayers.find((p) => p.playerId === selectedMarketPlayerId);
                            if (entry) {
                              setProposal((p) => ({
                                ...p,
                                playerId: entry.playerId,
                                sellingClubId: entry.status === 'free_agent' ? '' : (entry.clubId ?? '')
                              }));
                            }
                            setSelectedMarketPlayerId(null);
                            setPlayerCard(null);
                            proposalFormRef.current?.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          Make offer
                        </button>
                        <button
                          type="button"
                          className="px-4 py-3 rounded-xl bg-slate-700 text-slate-300 hover:bg-slate-600"
                          onClick={() => setSelectedMarketPlayerId(null)}
                        >
                          Close
                        </button>
                        </div>
                      </div>
                    </div>
                  )}
                  {!playerCardLoading && !playerCard && selectedMarketPlayerId && (
                    <div className="py-8 text-center text-slate-500">Could not load player details.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Transfer Proposal Card */}
          <div ref={proposalFormRef} className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800 shadow-xl">
            <div className="p-6 border-b border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <FontAwesomeIcon icon={faHandshake} className="text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">New Transfer Proposal</h2>
                    <p className="text-sm text-slate-400">Make an offer for any player</p>
                  </div>
                </div>
                {windowStatus && (
                  <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                    windowStatus.open 
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  }`}>
                    <FontAwesomeIcon icon={windowStatus.open ? faCircleCheck : faExclamationTriangle} />
                    <span>Transfer Window {windowStatus.open ? 'Open' : 'Closed'}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6">
              {/* Selected player from market (when filled via list) */}
              {proposal.playerId && (
                <div className="mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4">
                  <div className="text-xs text-slate-400 mb-1">Selected player for this proposal</div>
                  <div className="font-medium text-white">
                    {marketPlayers.find((p) => p.playerId === proposal.playerId)?.name ?? proposal.playerId}
                    {marketPlayers.find((p) => p.playerId === proposal.playerId) && (
                      <span className="text-slate-400 font-normal ml-2">
                        (ID: {proposal.playerId})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Choose a player from the list above and click &quot;Make offer&quot; to fill this automatically.</p>
                </div>
              )}

              {/* Scout Report Section (optional: when user has a Player ID) */}
              <div className="mb-6">
                <div className="flex items-center gap-3 mb-2">
                  <FontAwesomeIcon icon={faBinoculars} className="text-sky-400" />
                  <h3 className="font-semibold text-white">Scout report (optional)</h3>
                </div>
                <p className="text-sm text-slate-500 mb-3">If you already have a player ID, you can get a scout report here. Otherwise, pick a player from the market list above.</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <input
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                      value={proposal.playerId}
                      placeholder="Player ID (or select from list above)"
                      onChange={(e) => setProposal((p) => ({ ...p, playerId: e.target.value }))}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={scoutLoading || !proposal.playerId.trim()}
                    onClick={fetchScoutReport}
                    className="px-4 py-3 rounded-lg bg-sky-500/20 border border-sky-500/50 text-sky-300 hover:bg-sky-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  >
                    <FontAwesomeIcon icon={faBinoculars} />
                    {scoutLoading ? 'Scouting...' : 'Scout Player'}
                  </button>
                </div>
                
                {scoutReport && (
                  <div className="mt-4 rounded-xl bg-slate-800/50 border border-sky-500/30 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold text-white">Scout Report</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        scoutReport.recommendation === 'STRONG_BUY' ? 'bg-emerald-500/20 text-emerald-300' :
                        scoutReport.recommendation === 'PASS' ? 'bg-rose-500/20 text-rose-300' :
                        'bg-amber-500/20 text-amber-300'
                      }`}>
                        {scoutReport.recommendation}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-xs text-slate-400">Value Estimate</div>
                        <div className="text-sm font-semibold text-white">
                          €{(scoutReport.value_estimate?.estimated ?? 0).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Ability</div>
                        <div className="text-sm font-semibold text-emerald-300">
                          {scoutReport.overall_estimate?.estimated ?? '—'}/20
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Potential</div>
                        <div className="text-sm font-semibold text-cyan-300">
                          {scoutReport.potential_estimate?.estimated ?? '—'}/20
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Confidence</div>
                        <div className="text-sm font-semibold text-white">
                          {Math.round((scoutReport.confidence ?? 0) * 100)}%
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Proposal Form */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Player &amp; club (filled when you click &quot;Make offer&quot; on a player)</label>
                    <div className="space-y-3">
                      <input
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                        value={proposal.playerId}
                        placeholder="Player ID — select from list above"
                        onChange={(e) => setProposal((p) => ({ ...p, playerId: e.target.value }))}
                      />
                      <input
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                        value={proposal.sellingClubId ?? ''}
                        placeholder="Selling club ID (empty for free agents)"
                        onChange={(e) => setProposal((p) => ({ ...p, sellingClubId: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Transfer Type</label>
                    <select
                      title="transferType"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                      value={proposal.transferType}
                      onChange={(e) =>
                        setProposal((p) => ({
                          ...p,
                          transferType: e.target.value as any
                        }))
                      }
                    >
                      <option value="permanent">Permanent Transfer</option>
                      <option value="loan">Loan</option>
                      <option value="loan_with_option">Loan with Option</option>
                      <option value="free">Free Transfer</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Financial Terms</label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs text-slate-400 mb-1">Transfer Fee</div>
                        <div className="relative">
                          <FontAwesomeIcon icon={faEuroSign} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" />
                          <input
                            type="number"
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                            value={proposal.proposedFee}
                            onChange={(e) =>
                              setProposal((p) => ({ ...p, proposedFee: Number(e.target.value) || 0 }))
                            }
                            placeholder="0"
                          />
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 mb-1">Weekly Salary</div>
                        <div className="relative">
                          <FontAwesomeIcon icon={faEuroSign} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" />
                          <input
                            type="number"
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                            value={proposal.proposedContract.salary}
                            onChange={(e) =>
                              setProposal((p) => ({
                                ...p,
                                proposedContract: {
                                  ...p.proposedContract,
                                  salary: Number(e.target.value) || 0
                                }
                              }))
                            }
                            placeholder="0"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs text-slate-400 mb-1">Contract Years</div>
                      <input
                        placeholder="1"
                        type="number"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                        value={proposal.proposedContract.durationYears}
                        onChange={(e) =>
                          setProposal((p) => ({
                            ...p,
                            proposedContract: {
                              ...p.proposedContract,
                              durationYears: Number(e.target.value) || 1
                            }
                          }))
                        }
                        min="1"
                        max="5"
                      />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400 mb-1">Release Clause</div>
                      <div className="relative">
                        <FontAwesomeIcon icon={faEuroSign} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" />
                        <input
                          type="number"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                          value={proposal.proposedContract.releaseClause ?? ''}
                          onChange={(e) =>
                            setProposal((p) => ({
                              ...p,
                              proposedContract: {
                                ...p.proposedContract,
                                releaseClause: e.target.value ? Number(e.target.value) : undefined
                              }
                            }))
                          }
                          placeholder="Optional"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Acceptance Score & Submit */}
              <div className="mt-8 pt-6 border-t border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${
                      acceptanceScore > 0.6 ? 'bg-emerald-500/20' :
                      acceptanceScore > 0.3 ? 'bg-amber-500/20' :
                      'bg-rose-500/20'
                    } flex items-center justify-center`}>
                      <FontAwesomeIcon icon={faFunnelDollar} className={
                        acceptanceScore > 0.6 ? 'text-emerald-400' :
                        acceptanceScore > 0.3 ? 'text-amber-400' :
                        'text-rose-400'
                      } />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-slate-300">Estimated Acceptance</div>
                      <div className="text-xs text-slate-500">Based on offer terms</div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-white">{Math.round(acceptanceScore * 100)}%</div>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-4">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      acceptanceScore > 0.6 ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' :
                      acceptanceScore > 0.3 ? 'bg-gradient-to-r from-amber-400 to-amber-500' :
                      'bg-gradient-to-r from-rose-400 to-rose-500'
                    }`}
                    style={{ width: `${Math.round(acceptanceScore * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div ref={resultRef} className="text-sm text-slate-300">
                    {proposalResult && (
                      <span className={`flex items-center gap-2 ${proposalResult.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                        <FontAwesomeIcon icon={proposalResult.success ? faCircleCheck : faCircleXmark} />
                        {proposalResult.success
                          ? `Transfer Accepted – Fee: €${proposalResult.transfer?.fee.toLocaleString()}`
                          : `Transfer Rejected – ${proposalResult.message ?? 'Not accepted'}`}
                      </span>
                    )}
                  </div>
                  <button
                    disabled={submitting || (windowStatus !== null && !windowStatus.open)}
                    onClick={async () => {
                      try {
                        setSubmitting(true);
                        const res = await api.post<TransferResult>('/transfers/propose', proposal);
                        setProposalResult(res.data);
                        
                        if (resultRef.current) {
                          const el = resultRef.current;
                          if (res.data.success) {
                            setLastNewTransferId(res.data.transfer?.id ?? null);
                            gsap.fromTo(
                              el,
                              { backgroundColor: 'transparent' },
                              { 
                                backgroundColor: 'rgba(34,197,94,0.35)', 
                                duration: 0.3, 
                                yoyo: true, 
                                repeat: 1 
                              }
                            );
                          } else {
                            gsap.fromTo(
                              el,
                              { x: -4 },
                              { 
                                x: 0, 
                                duration: 0.1, 
                                ease: 'power1.out', 
                                yoyo: true, 
                                repeat: 5 
                              }
                            );
                          }
                        }
                        
                        if (res.data.success && res.data.transfer) {
                          const hist = await api.get<TransferHistoryResponse>('/transfers/history');
                          setTransfers(hist.data.transfers);
                        }
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
                      windowStatus?.open
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-600 hover:to-cyan-700 text-white hover:scale-105'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {submitting ? 'Submitting...' : windowStatus?.open ? 'Submit Transfer Proposal' : 'Window Closed'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div ref={historyRef} className="space-y-6">
          {/* Filters */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-5 border border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <FontAwesomeIcon icon={faFilter} className="text-sky-400" />
              <h3 className="font-semibold text-white">Filter Transfers</h3>
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-300">Type:</label>
                <select
                  title='mm'
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 transition-colors"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="all">All Types</option>
                  <option value="permanent">Permanent</option>
                  <option value="loan">Loan</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-300">Status:</label>
                <select
                  title='mm'
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500 transition-colors"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>

          {/* Transfer History */}
          {grouped.map(([season, list]) => (
            <div key={season} className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="p-5 border-b border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FontAwesomeIcon icon={faCalendar} className="text-cyan-400" />
                    <h3 className="text-lg font-semibold text-white">
                      Season {season}/{Number(season) + 1}
                    </h3>
                  </div>
                  <div className="text-sm text-slate-400">
                    {list.length} deals · €{list.reduce((sum, t) => sum + t.fee, 0).toLocaleString()} total
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Player
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        From
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        To
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Fee
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {list.map((t) => {
                      const isNew = t.id === lastNewTransferId;
                      const isCompleted = t.status === 'completed';
                      const transferNote = 
                        emotionMap.get(t.playerId) === 'very_unhappy'
                          ? issueMap.get(t.playerId)?.message || 'Frustrated by lack of game time.'
                          : null;
                      
                      return (
                        <tr 
                          key={t.id} 
                          className={`transition-colors hover:bg-slate-800/30 ${
                            isNew ? 'bg-emerald-500/5' : ''
                          }`}
                        >
                          <td className="py-4 px-6">
                            <div className="text-sm text-slate-300">{t.date}</div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="font-medium text-white">{t.playerName || t.playerId}</div>
                            {transferNote && (
                              <div className="text-xs text-amber-300 mt-1">{transferNote}</div>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <div className="text-sm text-slate-300">{t.fromClubId}</div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="text-sm text-slate-300">{t.toClubId}</div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              t.type === 'permanent' ? 'bg-blue-500/20 text-blue-300' :
                              'bg-purple-500/20 text-purple-300'
                            }`}>
                              {t.type}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div className="text-lg font-semibold text-white">
                              €{t.fee.toLocaleString()}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2">
                              <span className={`text-sm ${
                                t.status === 'completed' ? 'text-emerald-400' :
                                t.status === 'pending' ? 'text-amber-400' :
                                'text-rose-400'
                              }`}>
                                {t.status}
                              </span>
                              {isNew && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-medium">
                                  NEW
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sell Players Tab */}
      {activeTab === 'sell' && (
        <div className="space-y-6">
          {/* Sell Player Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-amber-500/20 shadow-xl">
            <div className="p-6 border-b border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <FontAwesomeIcon icon={faCoins} className="text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Sell Players</h2>
                    <p className="text-sm text-slate-400">List squad players for transfer</p>
                  </div>
                </div>
                {windowStatus && (
                  <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                    windowStatus.open 
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  }`}>
                    <FontAwesomeIcon icon={windowStatus.open ? faCircleCheck : faExclamationTriangle} />
                    <span>Transfer Window {windowStatus.open ? 'Open' : 'Closed'}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6">
              {/* Squad List */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Player
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Position
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        OVR
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Value
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Wage
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="py-4 px-6 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {squadPlayers.map((p) => {
                      const emotion = emotionMap.get(p.id);
                      return (
                        <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center">
                                <span className="font-bold text-slate-300">{p.name.charAt(0)}</span>
                              </div>
                              <div>
                                <div className="font-semibold text-white">{p.name}</div>
                                {emotion === 'very_unhappy' && (
                                  <div className="text-xs text-rose-400 flex items-center gap-1">
                                    <FontAwesomeIcon icon={faExclamationTriangle} />
                                    Unhappy
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="text-sm text-slate-300">{p.position ?? '—'}</div>
                          </td>
                          <td className="py-4 px-6">
                            <div className={`text-lg font-bold ${
                              (p.overall ?? 0) >= 80 ? 'text-emerald-400' :
                              (p.overall ?? 0) >= 70 ? 'text-amber-400' :
                              'text-slate-400'
                            }`}>
                              {p.overall ?? '—'}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="text-lg font-semibold text-white">
                              €{(p.value ?? 0).toLocaleString()}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="text-sm text-slate-300">
                              €{Math.round(p.wage ?? 0).toLocaleString()}/wk
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className={`text-xs px-2 py-1 rounded-full ${
                              emotion === 'very_unhappy' ? 'bg-rose-500/20 text-rose-300' :
                              emotion === 'unhappy' ? 'bg-amber-500/20 text-amber-300' :
                              'bg-slate-700 text-slate-300'
                            }`}>
                              {emotion || 'Content'}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <button
                              type="button"
                              disabled={!!windowStatus && !windowStatus.open}
                              className="px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-300 hover:bg-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                              onClick={() => {
                                setSellPlayerId(p.id);
                                setSellAskingPrice(String(p.value ?? 0));
                                setSellResult(null);
                              }}
                            >
                              <FontAwesomeIcon icon={faArrowRightFromBracket} />
                              Sell
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {squadPlayers.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4 text-slate-700">👥</div>
                  <h3 className="text-lg font-semibold text-white mb-2">No Squad Players</h3>
                  <p className="text-slate-400">Squad data not available</p>
                </div>
              )}

              {/* Sell Modal */}
              {sellPlayerId && (
                <div className="mt-6 p-5 rounded-xl bg-slate-800/50 border border-amber-500/30">
                  <div className="flex items-center gap-3 mb-4">
                    <FontAwesomeIcon icon={faFunnelDollar} className="text-amber-400" />
                    <h3 className="font-semibold text-white">Sell Player</h3>
                  </div>
                  
                  <div className="mb-4">
                    <div className="text-sm text-slate-300 mb-2">
                      Selling <strong className="text-white">{squadPlayers.find((x) => x.id === sellPlayerId)?.name ?? sellPlayerId}</strong>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="text-xs text-slate-400 mb-1">Market Value</div>
                        <div className="text-lg font-semibold text-white">
                          €{(squadPlayers.find((x) => x.id === sellPlayerId)?.value ?? 0).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 mb-1">Current Wage</div>
                        <div className="text-sm text-slate-300">
                          €{Math.round(squadPlayers.find((x) => x.id === sellPlayerId)?.wage ?? 0).toLocaleString()}/wk
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 mb-1">Overall Rating</div>
                        <div className="text-lg font-bold text-emerald-400">
                          {squadPlayers.find((x) => x.id === sellPlayerId)?.overall ?? '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Asking Price (€)</label>
                      <div className="relative">
                        <FontAwesomeIcon icon={faEuroSign} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" />
                        <input
                          type="number"
                          placeholder="0"
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-4 py-3 text-white focus:outline-none focus:border-amber-500 transition-colors"
                          value={sellAskingPrice}
                          onChange={(e) => setSellAskingPrice(e.target.value)}
                          min="0"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={sellSubmitting || (!!windowStatus && !windowStatus.open)}
                        className="px-6 py-3 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={async () => {
                          setSellSubmitting(true);
                          setSellResult(null);
                          try {
                            const payload: SellPlayerRequest = {
                              playerId: sellPlayerId,
                              askingPrice: Math.max(0, parseInt(sellAskingPrice, 10) || 0)
                            };
                            const res = await api.post<TransferResult>('/transfers/sell', payload);
                            setSellResult(res.data);
                            if (res.data.success) {
                              setSellPlayerId(null);
                              setSellAskingPrice('');
                              const [histRes, squadRes] = await Promise.all([
                                api.get<TransferHistoryResponse>('/transfers/history'),
                                api.get<SquadResponse>('/squad')
                              ]);
                              setTransfers(histRes.data.transfers);
                              setSquadPlayers(squadRes.data?.players ?? []);
                            }
                          } catch (e) {
                            setSellResult({ success: false, message: (e as Error).message });
                          } finally {
                            setSellSubmitting(false);
                          }
                        }}
                      >
                        {sellSubmitting ? 'Processing...' : 'List for Transfer'}
                      </button>
                      <button
                        type="button"
                        className="px-4 py-3 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
                        onClick={() => {
                          setSellPlayerId(null);
                          setSellAskingPrice('');
                          setSellResult(null);
                        }}
                      >
                        Cancel
                      </button>
                    </div>

                    {sellResult && (
                      <div className={`mt-3 p-3 rounded-lg ${
                        sellResult.success ? 'bg-emerald-500/20 border border-emerald-500/50' : 'bg-rose-500/20 border border-rose-500/50'
                      }`}>
                        <div className={`flex items-center gap-2 ${sellResult.success ? 'text-emerald-300' : 'text-rose-300'}`}>
                          <FontAwesomeIcon icon={sellResult.success ? faCircleCheck : faCircleXmark} />
                          <span className="font-medium">
                            {sellResult.success
                              ? `Player listed! Expected fee: €${sellResult.transfer?.fee.toLocaleString() ?? '—'}`
                              : `Failed: ${sellResult.message ?? 'Unable to sell player'}`}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};