import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  api,
  ClubSummary,
  CareerSummary,
  FixturesResponse,
  InboxItem,
  SquadEmotionStateResponse,
  TacticsResponse,
  InjuriesResponse,
  MatchPreviewResponse,
  CurrentDateResponse,
  AdvanceTimeResponse,
  AdvanceUntilNextMatchResponse,
  PlayTodayResponse
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChartLine, faCoins, faFaceSmile, faTrophy, faCalendarDay, faForward, faFutbol } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const DashboardPage = () => {
  const [club, setClub] = useState<ClubSummary | null>(null);
  const [career, setCareer] = useState<CareerSummary | null>(null);
  const [fixtures, setFixtures] = useState<FixturesResponse['fixtures']>([]);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [squadEmotions, setSquadEmotions] = useState<SquadEmotionStateResponse | null>(null);
  const [tactics, setTactics] = useState<TacticsResponse | null>(null);
  const [injuries, setInjuries] = useState<InjuriesResponse['injuries']>([]);
  const [matchPreview, setMatchPreview] = useState<MatchPreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState<string | null>(null);
  const [advanceLoading, setAdvanceLoading] = useState(false);
  const [playTodayLoading, setPlayTodayLoading] = useState(false);
  const [playTodayMessage, setPlayTodayMessage] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [boardNote, setBoardNote] = useState<string | null>(null);
  const [fanNote, setFanNote] = useState<string | null>(null);
  const [onboarding, setOnboarding] = useState({
    squadVisited: false,
    tacticsVisited: false,
    nextMatchReady: false
  });
  const headerRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      const [
        clubRes,
        careerRes,
        fixturesRes,
        emotionsRes,
        tacticsRes,
        injuriesRes,
        inboxRes,
        dateRes
      ] = await Promise.all([
        api.get<ClubSummary>('/club/current'),
        api.get<CareerSummary>('/career'),
        api.get<FixturesResponse>('/fixtures'),
        api.get<SquadEmotionStateResponse>('/squad/emotions'),
        api.get<TacticsResponse>('/tactics'),
        api.get<InjuriesResponse>('/medical/injuries'),
        api.get<InboxItem[]>('/inbox'),
        api.get<CurrentDateResponse>('/time/current')
      ]);
      setClub(clubRes.data);
      setCareer(careerRes.data);
      setFixtures(fixturesRes.data.fixtures.slice(0, 5));
      setSquadEmotions(emotionsRes.data);
      setTactics(tacticsRes.data);
      setInjuries(injuriesRes.data.injuries);
      setInbox(inboxRes.data);
      setCurrentDate(dateRes.data.currentDate || null);
    } finally {
      setLoading(false);
      setAdvanceLoading(false);
    }
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('onboarding_progress');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setOnboarding((prev) => ({
          squadVisited: Boolean(parsed.squadVisited ?? prev.squadVisited),
          tacticsVisited: Boolean(parsed.tacticsVisited ?? prev.tacticsVisited),
          nextMatchReady: Boolean(parsed.nextMatchReady ?? prev.nextMatchReady)
        }));
      } catch {
        localStorage.removeItem('onboarding_progress');
      }
    }
  }, []);

  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current, {
        opacity: 0,
        y: 12,
        duration: 0.4,
        ease: 'power2.out'
      });
    }
    if (gridRef.current) {
      gsap.from(gridRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.05
      });
    }
  }, [club, career, fixtures.length]);

  useEffect(() => {
    if (!club) return;
    const levelMap: Record<string, number> = {
      very_low: 0,
      low: 1,
      medium: 2,
      high: 3,
      very_high: 4,
      angry: 0,
      disappointed: 1,
      neutral: 2,
      happy: 3,
      ecstatic: 4
    };

    const boardLabel = club.boardConfidence || 'medium';
    const fanLabel = club.fanMood || 'neutral';

    const prevBoard = localStorage.getItem('boardConfidence') || 'medium';
    const prevFan = localStorage.getItem('fanMood') || 'neutral';

    const boardDelta = (levelMap[boardLabel] ?? 2) - (levelMap[prevBoard] ?? 2);
    const fanDelta = (levelMap[fanLabel] ?? 2) - (levelMap[prevFan] ?? 2);

    setBoardNote(
      Math.abs(boardDelta) >= 2
        ? boardDelta > 0
          ? 'Board delighted by recent momentum.'
          : 'Board disappointed by recent form.'
        : null
    );
    setFanNote(
      Math.abs(fanDelta) >= 2
        ? fanDelta > 0
          ? 'Fans delighted with your attacking football.'
          : 'Fans restless after recent results.'
        : null
    );

    localStorage.setItem('boardConfidence', boardLabel);
    localStorage.setItem('fanMood', fanLabel);
  }, [club]);

  const pointsPerGame = useMemo(() => {
    if (!career || !career.totalMatches) return null;
    return (career.wins * 3 + career.draws) / career.totalMatches;
  }, [career]);

  const goalDiff = (career?.goalsScored ?? 0) - (career?.goalsConceded ?? 0);

  const upcomingFixtures = useMemo(
    () => fixtures.filter((f) => f.status === 'upcoming'),
    [fixtures]
  );
  const previousFixtures = useMemo(
    () => fixtures.filter((f) => f.status !== 'upcoming'),
    [fixtures]
  );

  const nextMatch = useMemo(() => {
    if (!upcomingFixtures.length) return null;
    return [...upcomingFixtures].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    )[0];
  }, [upcomingFixtures]);

  const isMatchDay = useMemo(() => {
    if (!nextMatch || !currentDate) return false;
    const matchDateStr = nextMatch.date.slice(0, 10);
    const todayStr = currentDate.slice(0, 10);
    return matchDateStr === todayStr;
  }, [nextMatch, currentDate]);

  useEffect(() => {
    if (!nextMatch) return;
    setOnboarding((prev) => {
      const updated = { ...prev, nextMatchReady: true };
      localStorage.setItem('onboarding_progress', JSON.stringify(updated));
      return updated;
    });
  }, [nextMatch]);

  const decoratedFixtures = useMemo(() => {
    const now = new Date();
    return fixtures.map((f) => {
      const d = new Date(f.date);
      let daysDiff: number | null = null;
      if (!Number.isNaN(d.getTime())) {
        daysDiff = Math.round(
          (d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
      }
      return { ...f, daysDiff };
    });
  }, [fixtures]);

  const recentResults = useMemo(
    () =>
      decoratedFixtures
        .filter((f) => f.status !== 'upcoming')
        .slice(0, 3),
    [decoratedFixtures]);

  const boardLabel = club?.boardConfidence || 'medium';
  const fanLabel = club?.fanMood || 'neutral';
  const formLabel = club?.recentFormTag || 'mixed';

  const competitionStats = useMemo(() => {
    const stats: Record<string, { played: number; upcoming: number }> = {};
    for (const f of fixtures) {
      const key = f.competition;
      if (!stats[key]) {
        stats[key] = { played: 0, upcoming: 0 };
      }
      if (f.status === 'upcoming') stats[key].upcoming += 1;
      else stats[key].played += 1;
    }
    return Object.entries(stats).slice(0, 3);
  }, [fixtures]);

  const squadPrepStats = useMemo(() => {
    if (!squadEmotions || !squadEmotions.players.length) {
      return { avgMorale: null, avgFatigue: null, unhappy: 0, exhausted: 0 };
    }
    const players = squadEmotions.players;
    const avgMorale =
      players.reduce((sum, p) => sum + (p.morale ?? 0), 0) / players.length;
    const avgFatigue =
      players.reduce((sum, p) => sum + (p.fatigue ?? 0), 0) / players.length;
    const unhappy = players.filter(
      (p) => p.emotionTag === 'unhappy' || p.emotionTag === 'very_unhappy'
    ).length;
    const exhausted = players.filter((p) => p.emotionTag === 'exhausted').length;
    return { avgMorale, avgFatigue, unhappy, exhausted };
  }, [squadEmotions]);

  const injuryCount = injuries.length;

  const handleAdvanceDays = async (days: number) => {
    setAdvanceLoading(true);
    try {
      const res = await api.post<AdvanceTimeResponse>('/time/advance', { days });
      setCurrentDate(res.data.currentDate || null);
      await loadData();
    } catch (e) {
      console.error(e);
      setAdvanceLoading(false);
    }
  };

  const handleAdvanceUntilNextMatch = async () => {
    setAdvanceLoading(true);
    try {
      const res = await api.post<AdvanceUntilNextMatchResponse>('/time/advance-until-next-match');
      setCurrentDate(res.data.currentDate || null);
      await loadData();
    } catch (e) {
      console.error(e);
      setAdvanceLoading(false);
    }
  };

  const handlePlayToday = async () => {
    if (!nextMatch?.matchId) return;
    setPlayTodayMessage(null);
    setPlayTodayLoading(true);
    try {
      await api.post(`/matches/${nextMatch.matchId}/start-live`);
      setPlayTodayLoading(false);
      navigate(`/matches/${nextMatch.matchId}/live`);
    } catch (e) {
      console.error(e);
      setPlayTodayMessage({ type: 'error', text: 'Impossible de lancer le match en direct.' });
      setTimeout(() => setPlayTodayMessage(null), 5000);
      setPlayTodayLoading(false);
    }
  };

  // Charger un aperçu de l'adversaire pour le prochain match
  useEffect(() => {
    const loadPreview = async () => {
      if (!nextMatch) {
        setMatchPreview(null);
        return;
      }
      try {
        const res = await api.get<MatchPreviewResponse>(`/matches/${nextMatch.matchId}/preview`);
        setMatchPreview(res.data);
      } catch (e) {
        console.error(e);
      }
    };
    loadPreview().catch(console.error);
  }, [nextMatch]);

  if (loading) return <div className="page">Loading dashboard...</div>;
  if (!club || !career)
    return (
      <div className="page flex items-center justify-center">
        <div className="card max-w-md text-center space-y-3">
          <h1 className="text-xl font-semibold text-slate-100">No career loaded</h1>
          <p className="text-sm text-slate-400">
            You don&apos;t have an active career yet. Start a new one to access the full dashboard.
          </p>
          <button
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500/90 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
            onClick={() => navigate('/career/new')}
          >
            Start new career
          </button>
        </div>
      </div>
    );

  return (
    <div className="page dashboard-page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-gradient-to-r from-emerald-500/20 via-sky-500/10 to-cyan-500/20 p-[1px] shadow-2xl"
      >
        <div className="rounded-2xl bg-slate-950/95 px-4 py-4 md:px-6 md:py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-slate-400">Club dashboard</div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{club.name}</h1>
            <p className="text-sm text-slate-300 mt-1">
              {club.city}, {club.country} · League:{' '}
              <span className="font-semibold text-sky-300">{club.leagueName || club.leagueId || 'Unknown'}</span>
            </p>
            <p className="text-sm text-slate-300">
              Season objective:{' '}
              <span className="font-semibold text-emerald-300">
                {club.seasonObjective || 'N/A'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs md:text-sm">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-emerald-500/40">
              <FontAwesomeIcon icon={faChartLine} className="text-emerald-400" />
              <span className="text-slate-200">
                Board: <span className="font-semibold">{boardLabel}</span>
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-sky-500/40">
              <FontAwesomeIcon icon={faFaceSmile} className="text-sky-400" />
              <span className="text-slate-200">
                Fans: <span className="font-semibold">{fanLabel}</span>
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-cyan-500/40">
              <FontAwesomeIcon icon={faCoins} className="text-cyan-300" />
              <span className="text-slate-200">
                Form: <span className="font-semibold">{formLabel}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="flex items-center gap-2 text-slate-100">
          <FontAwesomeIcon icon={faCalendarDay} className="text-amber-400" />
          Calendrier
        </h2>
        <p className="text-sm text-slate-300 mt-1">
          Date actuelle : <span className="font-semibold text-slate-100">{currentDate || '—'}</span>
        </p>
        <p className="text-xs text-slate-400 mt-0.5 mb-3">
          Avancer les jours met à jour le calendrier et simule automatiquement les matchs les jours de match.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={advanceLoading}
            onClick={() => handleAdvanceDays(1)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <FontAwesomeIcon icon={faForward} className="text-[0.65rem]" />
            +1 jour
          </button>
          <button
            type="button"
            disabled={advanceLoading}
            onClick={() => handleAdvanceDays(7)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <FontAwesomeIcon icon={faForward} className="text-[0.65rem]" />
            +7 jours
          </button>
          <button
            type="button"
            disabled={advanceLoading}
            onClick={handleAdvanceUntilNextMatch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600/80 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Jusqu&apos;au prochain match
          </button>
        </div>
        {advanceLoading && (
          <p className="text-xs text-slate-400 mt-2">Avancement en cours…</p>
        )}
      </div>

      {isMatchDay && nextMatch && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-amber-500/20 p-[1px] border border-amber-500/40 shadow-xl">
          <div className="rounded-2xl bg-slate-950/95 px-4 py-5 md:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-amber-200">
                <FontAwesomeIcon icon={faFutbol} className="text-amber-400" />
                C&apos;est le jour du match !
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                {nextMatch.competition} – {nextMatch.homeTeam} vs {nextMatch.awayTeam}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Cliquez sur &quot;Jouer le match&quot; pour lancer la simulation (sans avancer la date).
              </p>
            </div>
            <button
              type="button"
              disabled={playTodayLoading}
              onClick={handlePlayToday}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <FontAwesomeIcon icon={faFutbol} />
              {playTodayLoading ? 'Simulation en cours…' : 'Jouer le match'}
            </button>
          </div>
          {playTodayMessage && (
            <div
              className={`mt-3 rounded-lg px-3 py-2 text-sm ${
                playTodayMessage.type === 'success'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                  : playTodayMessage.type === 'error'
                    ? 'bg-red-500/20 text-red-200 border border-red-500/40'
                    : 'bg-slate-500/20 text-slate-200 border border-slate-500/40'
              }`}
            >
              {playTodayMessage.text}
            </div>
          )}
        </div>
      )}

      {(boardNote || fanNote) && (
        <div className="card text-sm text-slate-300">
          <div className="font-semibold text-slate-100 mb-1">Board & fans update</div>
          {boardNote && <div>• {boardNote}</div>}
          {fanNote && <div>• {fanNote}</div>}
        </div>
      )}

      {inbox.length > 0 && (
        <div className="card text-sm text-slate-300">
          <div className="font-semibold text-slate-100 mb-2">Inbox</div>
          <div className="space-y-2">
            {inbox.slice(0, 4).map((item) => (
              <div key={item.id} className="rounded-lg border border-slate-700/60 bg-slate-900/70 px-3 py-2">
                <div className="text-[0.7rem] uppercase tracking-wide text-slate-400">
                  {item.type}
                </div>
                <div className="font-semibold text-slate-100">{item.title}</div>
                <div className="text-[0.8rem] text-slate-300">{item.body}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {career.totalMatches === 0 && (
        <div className="card text-sm text-slate-300">
          <div className="text-sm font-semibold text-slate-100">Next steps</div>
          <p className="text-[0.75rem] text-slate-400 mt-1">
            Get set for your first match by checking these three items.
          </p>
          <div className="mt-3 grid md:grid-cols-3 gap-2 text-xs">
            <div className="flex items-center gap-2">
              <input placeholder="emotions squad" type="checkbox" readOnly checked={onboarding.squadVisited} />
              <span>Squad & emotions</span>
            </div>
            <div className="flex items-center gap-2">
              <input placeholder="tactics" type="checkbox" readOnly checked={onboarding.tacticsVisited} />
              <span>Tactics</span>
            </div>
            <div className="flex items-center gap-2">
              <input placeholder="nextMatch" type="checkbox" readOnly checked={onboarding.nextMatchReady} />
              <span>Prepare next match</span>
            </div>
          </div>
        </div>
      )}

      <section ref={gridRef} className="dashboard-grid">
        <div className="card">
          <h2>Club</h2>
          <p>
            Reputation: <span className="font-semibold">{club.reputation ?? 'N/A'}</span>
          </p>
          <p>
            Objective:{' '}
            <span className="font-semibold text-emerald-300">
              {club.seasonObjective || 'N/A'}
            </span>
          </p>
        </div>
        <div className="card">
          <h2>Career</h2>
          <p>Reputation: {career.reputation}</p>
          <p>
            Matches: {career.totalMatches} (W {career.wins} / D {career.draws} / L {career.losses})
          </p>
          <p>
            Goals: {career.goalsScored} / {career.goalsConceded} ({goalDiff >= 0 ? '+' : ''}
            {goalDiff})
          </p>
          {pointsPerGame != null && (
            <p>
              Points per game:{' '}
              <span className="font-semibold">{pointsPerGame.toFixed(2)}</span>
            </p>
          )}
          <p className="inline-flex items-center gap-2 mt-1">
            <FontAwesomeIcon icon={faTrophy} className="text-amber-300" />
            Trophies: {career.trophies.join(', ') || 'None yet'}
          </p>
        </div>
        <div className="card">
          <h2>Upcoming fixtures</h2>
          {upcomingFixtures.length === 0 && <p>No upcoming fixtures.</p>}
          <ul className="space-y-2 text-sm">
            {upcomingFixtures.map((f) => (
              <li key={f.matchId} className="border-b border-slate-700/60 pb-1 last:border-none">
                <div className="font-semibold text-slate-100">{f.competition}</div>
                <div className="text-slate-300">
                  {f.date} – {f.homeTeam} vs {f.awayTeam}
                </div>
                <div className="text-xs text-slate-400">Status: {f.status}</div>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2>Next match preparation</h2>
          {nextMatch ? (
            <div className="text-sm text-slate-200 space-y-2">
              <div>
                <div className="font-semibold text-slate-100">
                  {nextMatch.competition}
                </div>
                <div className="text-slate-300">
                  {nextMatch.date} – {nextMatch.homeTeam} vs {nextMatch.awayTeam}
                </div>
                <div className="text-xs text-slate-400">
                  Status: {nextMatch.status}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
                <div>
                  <div className="text-slate-400 mb-0.5">Squad</div>
                  <div>
                    Morale:{' '}
                    <span className="font-semibold">
                      {squadPrepStats.avgMorale != null
                        ? squadPrepStats.avgMorale.toFixed(1)
                        : '-'}
                    </span>
                  </div>
                  <div>
                    Fatigue:{' '}
                    <span className="font-semibold">
                      {squadPrepStats.avgFatigue != null
                        ? squadPrepStats.avgFatigue.toFixed(1)
                        : '-'}
                    </span>
                  </div>
                  <div>
                    Unhappy / exhausted:{' '}
                    <span className="font-semibold">
                      {squadPrepStats.unhappy}/{squadPrepStats.exhausted}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 mb-0.5">Tactics & medical</div>
                  <div>
                    Mentality:{' '}
                    <span className="font-semibold">
                      {tactics?.mentality || '-'}
                    </span>
                  </div>
                  <div>
                    Style:{' '}
                    <span className="font-semibold">
                      {tactics?.style || '-'}
                    </span>
                  </div>
                  <div>
                    Injuries:{' '}
                    <span className="font-semibold">{injuryCount}</span>
                  </div>
                </div>
              </div>
              {matchPreview && (
                <div className="mt-2 border-t border-slate-800 pt-2 text-xs text-slate-300 space-y-1">
                  <div className="text-slate-400 mb-0.5">Opponent scouting</div>
                  <div>
                    {matchPreview.opponentName} – formation{' '}
                    <span className="font-semibold">{matchPreview.opponentFormation}</span>, style{' '}
                    <span className="font-semibold">{matchPreview.opponentStyle}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-[0.7rem] text-emerald-300">
                      Form: {matchPreview.opponentRecentForm.join(' ')}
                    </span>
                    <span className="text-[0.7rem] text-slate-400">
                      Strengths: {matchPreview.strengths.join(', ')}
                    </span>
                    <span className="text-[0.7rem] text-slate-400">
                      Weaknesses: {matchPreview.weaknesses.join(', ')}
                    </span>
                  </div>
                  <div className="text-[0.7rem] text-slate-400">
                    Key players:{' '}
                    {matchPreview.keyPlayers
                      .map((p) => `${p.name} (${p.position}, ${p.overall})`)
                      .join(' · ')}
                  </div>
                </div>
              )}
              <div className="mt-2 flex gap-2 text-xs">
                <Link
                  to="/tactics"
                  className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 hover:bg-slate-800 transition-colors"
                >
                  Adjust tactics vs opponent
                </Link>
                <Link
                  to="/squad?filter=fatigue_high"
                  className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 hover:bg-slate-800 transition-colors"
                >
                  Rotate squad (high fatigue)
                </Link>
              </div>
              <div className="mt-1 text-[0.75rem] text-slate-400">
                Adjust emotions, tactics and treat injuries before kick-off.
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No upcoming match scheduled.</p>
          )}
        </div>
        <div className="card">
          <h2>Competitions & recent results</h2>
          <p className="text-xs text-slate-400 mb-2">
            Snapshot of current activity across competitions and last results.
          </p>
          <div className="text-xs text-slate-300 space-y-1 mb-2">
            {competitionStats.map(([name, s]) => (
              <div key={name} className="flex items-center justify-between">
                <span>{name}</span>
                <span>
                  {s.played} played · {s.upcoming} upcoming
                </span>
              </div>
            ))}
            {competitionStats.length === 0 && (
              <p className="text-slate-400">No competition data yet.</p>
            )}
          </div>
          <div className="mt-2">
            <div className="text-xs font-semibold text-slate-300 mb-1">
              Recent matches
            </div>
            {recentResults.length === 0 ? (
              <p className="text-xs text-slate-400">No matches played yet.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {recentResults.map((f) => (
                  <li key={f.matchId} className="text-slate-300">
                    <span className="text-slate-400">{f.date}</span> –{' '}
                    {f.homeTeam} vs {f.awayTeam}{' '}
                    <span className="text-slate-500">({f.status})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="card">
          <h2>Shortcuts</h2>
          <p className="text-xs text-slate-400 mb-2">
            Jump quickly to key management areas.
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Link
              to="/squad"
              className="rounded-xl bg-slate-900/80 border border-slate-700/80 px-3 py-2 hover:bg-slate-800 transition-colors"
            >
              Squad & emotions
            </Link>
            <Link
              to="/tactics"
              className="rounded-xl bg-slate-900/80 border border-slate-700/80 px-3 py-2 hover:bg-slate-800 transition-colors"
            >
              Tactics board
            </Link>
            <Link
              to="/transfers"
              className="rounded-xl bg-slate-900/80 border border-slate-700/80 px-3 py-2 hover:bg-slate-800 transition-colors"
            >
              Transfers center
            </Link>
            <Link
              to="/finances"
              className="rounded-xl bg-slate-900/80 border border-slate-700/80 px-3 py-2 hover:bg-slate-800 transition-colors"
            >
              Finances & FFP
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

