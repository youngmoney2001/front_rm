import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  api,
  LiveEventSummary,
  LiveStatePayload,
  MatchMetaResponse,
  MatchPreviewResponse,
  PreMatchResponse,
  ClubSummary,
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFutbol,
  faPlay,
  faStopwatch,
  faTimeline,
  faChevronRight,
  faUsers,
  faTable,
  faUserTie,
  faBullhorn,
  faExchangeAlt,
  faProjectDiagram,
  faTimes,
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

type PreMatchStep = 'lineups' | 'standings_tactics' | 'coaches_referee' | 'kickoff' | 'live';

/** Positions approximatives formation 4-3-3 (x, y en %) */
const FORMATION_433 = [
  { x: 5, y: 50 },   // GK
  { x: 18, y: 18 },  { x: 18, y: 50 },  { x: 18, y: 82 },  // DEF
  { x: 38, y: 30 },  { x: 38, y: 50 },  { x: 38, y: 70 },  // MID
  { x: 62, y: 25 },  { x: 62, y: 50 },  { x: 62, y: 75 },  // FWD
];

function formationToSlots(formation: string): { x: number; y: number }[] {
  const f = (formation || '4-3-3').trim();
  if (f === '4-4-2') {
    return [
      { x: 5, y: 50 },
      { x: 18, y: 18 }, { x: 18, y: 50 }, { x: 18, y: 82 },
      { x: 42, y: 30 }, { x: 42, y: 50 }, { x: 42, y: 70 },
      { x: 68, y: 35 }, { x: 68, y: 65 },
    ];
  }
  return FORMATION_433;
}

function SubstitutionModal({
  matchId,
  meta,
  state,
  preMatch,
  userClubId,
  substitutionOut,
  substitutionIn,
  onOutChange,
  onInChange,
  onClose,
  onSuccess,
}: {
  matchId: string;
  meta: MatchMetaResponse;
  state: LiveStatePayload | null;
  preMatch: PreMatchResponse | null;
  userClubId: string | null;
  substitutionOut: string;
  substitutionIn: string;
  onOutChange: (id: string) => void;
  onInChange: (id: string) => void;
  onClose: () => void;
  onSuccess: (message: string | null) => void;
}) {
  const userTeamSide = meta && userClubId ? (meta.homeTeam.id === userClubId ? 'home' : 'away') : 'home';
  const teamId = userTeamSide === 'home' ? meta.homeTeam.id : meta.awayTeam.id;
  const onPitch = (state?.players ?? []).filter((p) => p.teamId === teamId);
  const lineup = userTeamSide === 'home' ? (preMatch?.homeLineup ?? []) : (preMatch?.awayLineup ?? []);
  const onPitchIds = new Set(onPitch.map((p) => p.id));
  const substitutes = lineup.filter((p) => !onPitchIds.has(p.id));
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!substitutionOut || !substitutionIn) return;
    setLoading(true);
    try {
      const res = await api.post<{ success?: boolean; message?: string }>(`/matches/${matchId}/substitution`, {
        playerOutId: substitutionOut,
        playerInId: substitutionIn,
        team: userTeamSide,
      });
      onSuccess(res.data?.message ?? null);
    } catch (e) {
      console.error(e);
      onSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="card max-w-md w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-slate-100">Remplacement</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="text-slate-400 block mb-1">Joueur sortant</span>
            <select
              value={substitutionOut}
              onChange={(e) => onOutChange(e.target.value)}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-2"
            >
              <option value="">— Choisir —</option>
              {onPitch.map((p) => (
                <option key={p.id} value={p.id}>{p.number ?? ''} {p.role ?? ''}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-400 block mb-1">Joueur entrant</span>
            <select
              value={substitutionIn}
              onChange={(e) => onInChange(e.target.value)}
              className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-2"
            >
              <option value="">— Choisir —</option>
              {substitutes.map((p) => (
                <option key={p.id} value={p.id}>{p.number ?? ''} {p.name} ({p.position})</option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-lg bg-slate-700 text-slate-200 text-sm">Annuler</button>
          <button type="button" onClick={handleSubmit} disabled={loading || !substitutionOut || !substitutionIn} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-50">Confirmer</button>
        </div>
      </div>
    </div>
  );
}

function FormationModal({
  matchId,
  userClubId,
  meta,
  formationChoice,
  onChoiceChange,
  onClose,
  onSuccess,
}: {
  matchId: string;
  userClubId: string | null;
  meta: MatchMetaResponse;
  formationChoice: string;
  onChoiceChange: (s: string) => void;
  onClose: () => void;
  onSuccess: (message: string | null) => void;
}) {
  const userTeamSide = meta && userClubId ? (meta.homeTeam.id === userClubId ? 'home' : 'away') : 'home';
  const [loading, setLoading] = useState(false);
  const formations = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await api.post<{ success?: boolean; message?: string }>(`/matches/${matchId}/formation`, {
        formation: formationChoice,
        team: userTeamSide,
      });
      onSuccess(res.data?.message ?? null);
    } catch (e) {
      console.error(e);
      onSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="card max-w-sm w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-slate-100">Changer formation</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <label className="block text-sm">
          <span className="text-slate-400 block mb-1">Formation</span>
          <select
            value={formationChoice}
            onChange={(e) => onChoiceChange(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-2"
          >
            {formations.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </label>
        <div className="mt-4 flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-lg bg-slate-700 text-slate-200 text-sm">Annuler</button>
          <button type="button" onClick={handleSubmit} disabled={loading} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-50">Confirmer</button>
        </div>
      </div>
    </div>
  );
}

export const MatchLivePage = () => {
  const { matchId } = useParams();
  const [meta, setMeta] = useState<MatchMetaResponse | null>(null);
  const [preMatch, setPreMatch] = useState<PreMatchResponse | null>(null);
  const [preMatchStep, setPreMatchStep] = useState<PreMatchStep>('lineups');
  const [matchStarted, setMatchStarted] = useState(false);
  const [state, setState] = useState<LiveStatePayload | null>(null);
  const [events, setEvents] = useState<LiveEventSummary[]>([]);
  const [playing, setPlaying] = useState(true);
  const [preview, setPreview] = useState<MatchPreviewResponse | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const pitchRef = useRef<HTMLDivElement | null>(null);
  const headerGlowRef = useRef<HTMLDivElement | null>(null);
  const lastScoreRef = useRef<{ home: number; away: number } | null>(null);
  const commentaryRef = useRef<HTMLParagraphElement | null>(null);
  const kickoffRef = useRef<HTMLDivElement | null>(null);
  const [possession, setPossession] = useState<{ home: number; away: number }>({ home: 50, away: 50 });
  const [tacticsPanelOpen, setTacticsPanelOpen] = useState(false);
  const [substitutionModalOpen, setSubstitutionModalOpen] = useState(false);
  const [formationModalOpen, setFormationModalOpen] = useState(false);
  const [userClubId, setUserClubId] = useState<string | null>(null);
  const [substitutionOut, setSubstitutionOut] = useState<string>('');
  const [substitutionIn, setSubstitutionIn] = useState<string>('');
  const [formationChoice, setFormationChoice] = useState<string>('4-3-3');
  const [tacticalMessage, setTacticalMessage] = useState<string | null>(null);

  // Club du joueur (pour savoir quelle équipe gérer en tactique)
  useEffect(() => {
    api.get<ClubSummary>('/club/current').then((res) => setUserClubId(res.data?.id ?? null)).catch(() => {});
  }, []);

  // Chargement meta + pre-match ; si le match a déjà un état live (en cours ou terminé), on passe directement en vue live
  useEffect(() => {
    if (!matchId) return;
    api
      .get<MatchMetaResponse>(`/matches/${matchId}`)
      .then((res) => setMeta(res.data))
      .catch(console.error);
    api
      .get<PreMatchResponse>(`/matches/${matchId}/pre-match`)
      .then((res) => setPreMatch(res.data))
      .catch(() => setPreMatch(null));
    api
      .get<MatchPreviewResponse>(`/matches/${matchId}/preview`)
      .then((res) => setPreview(res.data))
      .catch(console.error);
    api
      .get<LiveStatePayload>(`/matches/${matchId}/state`)
      .then((res) => {
        setState(res.data);
        setMatchStarted(true);
        setPreMatchStep('live');
        if (res.data.phase === 'fulltime') setPlaying(false);
      })
      .catch(() => {});
  }, [matchId]);

  // Poll state une fois le match démarré
  useEffect(() => {
    if (!matchId || !matchStarted || !playing) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await api.get<LiveStatePayload>(`/matches/${matchId}/state`);
        if (!cancelled) {
          setState(res.data);
          if (res.data.phase === 'fulltime') setPlaying(false);
        }
      } catch (e) {
        if (!cancelled) {
          const status = (e as { response?: { status?: number } })?.response?.status;
          if (status !== 404) console.error(e);
        }
      }
    };
    poll();
    const id = setInterval(poll, 1200);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [matchId, matchStarted, playing]);

  const startMatch = useCallback(async () => {
    if (!matchId) return;
    try {
      await api.post(`/matches/${matchId}/start-live`, {});
      setMatchStarted(true);
      setPreMatchStep('kickoff');
    } catch (e) {
      console.error(e);
      setMatchStarted(true);
      setPreMatchStep('live');
    }
  }, [matchId]);

  const goNextPreMatchStep = useCallback(() => {
    if (preMatchStep === 'lineups') setPreMatchStep('standings_tactics');
    else if (preMatchStep === 'standings_tactics') setPreMatchStep('coaches_referee');
    else if (preMatchStep === 'coaches_referee') {
      setPreMatchStep('kickoff');
      startMatch();
    }
  }, [preMatchStep, startMatch]);

  // Animation coup d'envoi
  useEffect(() => {
    if (preMatchStep !== 'kickoff' || !kickoffRef.current) return;
    const el = kickoffRef.current;
    gsap.fromTo(el, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.2)' });
    gsap.fromTo(el.querySelector('.kickoff-title'), { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 0.2 });
    const t = setTimeout(() => {
      setPreMatchStep('live');
    }, 2500);
    return () => clearTimeout(t);
  }, [preMatchStep]);

  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current, { opacity: 0, y: 10, duration: 0.3, ease: 'power2.out' });
    }
  }, [meta]);

  useEffect(() => {
    if (!state || !headerGlowRef.current) return;
    const prev = lastScoreRef.current;
    lastScoreRef.current = state.score as { home: number; away: number };
    if (!prev) return;
    const goalScored = prev.home !== state.score.home || prev.away !== state.score.away;
    if (!goalScored) return;
    gsap.fromTo(headerGlowRef.current, { opacity: 0 }, { opacity: 0.4, duration: 0.2, yoyo: true, repeat: 2, ease: 'power1.out' });
  }, [state?.score]);

  useEffect(() => {
    if (!state || !pitchRef.current) return;
    const ctx = gsap.context(() => {
      state.players.forEach((p) => {
        gsap.to(`[data-player-id="${p.id}"]`, {
          left: `${p.x}%`,
          top: `${100 - p.y}%`,
          duration: 0.4,
          ease: 'power2.out',
        });
      });
      gsap.to('[data-role="ball"]', {
        left: `${state.ball.x}%`,
        top: `${100 - state.ball.y}%`,
        duration: 0.4,
        ease: 'power2.out',
      });
    }, pitchRef);
    return () => ctx.revert();
  }, [state]);

  useEffect(() => {
    if (!state || !meta) return;
    const holder = state.players.find((p) => p.hasBall);
    if (!holder) return;
    const isHome = holder.teamId === meta.homeTeam.id;
    setPossession((prev) => {
      const totalSamples = prev.home + prev.away + 1;
      const homeSamples = prev.home + (isHome ? 1 : 0);
      const awaySamples = prev.away + (!isHome ? 1 : 0);
      return {
        home: Math.round((homeSamples / totalSamples) * 100),
        away: Math.round((awaySamples / totalSamples) * 100),
      };
    });
  }, [state, meta]);

  useEffect(() => {
    if (!state?.commentary || !commentaryRef.current) return;
    gsap.fromTo(commentaryRef.current, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' });
  }, [state?.commentary]);

  useEffect(() => {
    const current = state?.currentEvent;
    if (!current) return;
    setEvents((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].id === current.id) return prev;
      const next = [...prev, current];
      if (next.length > 10) next.shift();
      return next;
    });
  }, [state?.currentEvent]);

  if (!meta) {
    return (
      <div className="page flex flex-col items-center justify-center gap-4 py-12">
        <div className="text-slate-300">Chargement du match…</div>
      </div>
    );
  }

  const homeColor = meta.homeTeam.colorPrimary;
  const awayColor = meta.awayTeam.colorPrimary;

  // ---------- Phase pré-match (avant coup d'envoi) ----------
  if (!matchStarted || preMatchStep === 'lineups' || preMatchStep === 'standings_tactics' || preMatchStep === 'coaches_referee' || preMatchStep === 'kickoff') {
    return (
      <div className="page match-page space-y-6">
        <div ref={headerRef} className="rounded-2xl bg-slate-900/90 border border-slate-700/50 px-4 py-4">
          <div className="text-xs uppercase tracking-widest text-slate-400">Avant-match</div>
          <div className="flex items-center gap-2 text-xl font-semibold mt-1">
            <span style={{ color: homeColor }}>{meta.homeTeam.shortName}</span>
            <span className="text-slate-400">–</span>
            <span style={{ color: awayColor }}>{meta.awayTeam.shortName}</span>
          </div>
        </div>

        {preMatchStep === 'lineups' && (
          <div className="card space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <FontAwesomeIcon icon={faUsers} className="text-emerald-400" />
              Compositions
            </h2>
            {!preMatch ? (
              <div className="py-8 text-center text-slate-400">Chargement des compositions…</div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="text-sm font-medium mb-2" style={{ color: homeColor }}>{meta.homeTeam.shortName}</div>
                    <ul className="space-y-1 text-sm">
                      {(preMatch.homeLineup ?? []).slice(0, 11).map((p, i) => (
                        <li key={p.id} className="flex items-center gap-2 text-slate-200">
                          <span className="w-6 text-slate-400">{p.number ?? i + 1}</span>
                          <span className="flex-1">{p.name}</span>
                          <span className="text-slate-500 text-xs">{p.position}</span>
                        </li>
                      ))}
                    </ul>
                    {(preMatch.homeLineup?.length ?? 0) > 11 && (
                      <div className="mt-2 pt-2 border-t border-slate-700">
                        <div className="text-xs text-slate-500 mb-1">Remplaçants</div>
                        {preMatch.homeLineup.slice(11, 18).map((p) => (
                          <div key={p.id} className="text-xs text-slate-400">{p.number} {p.name}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium mb-2" style={{ color: awayColor }}>{meta.awayTeam.shortName}</div>
                    <ul className="space-y-1 text-sm">
                      {(preMatch.awayLineup ?? []).slice(0, 11).map((p, i) => (
                        <li key={p.id} className="flex items-center gap-2 text-slate-200">
                          <span className="w-6 text-slate-400">{p.number ?? i + 1}</span>
                          <span className="flex-1">{p.name}</span>
                          <span className="text-slate-500 text-xs">{p.position}</span>
                        </li>
                      ))}
                    </ul>
                    {(preMatch.awayLineup?.length ?? 0) > 11 && (
                      <div className="mt-2 pt-2 border-t border-slate-700">
                        <div className="text-xs text-slate-500 mb-1">Remplaçants</div>
                        {preMatch.awayLineup.slice(11, 18).map((p) => (
                          <div key={p.id} className="text-xs text-slate-400">{p.number} {p.name}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
            <button onClick={goNextPreMatchStep} className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-2">
              Suivant : Classement & tactiques <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </div>
        )}

        {preMatchStep === 'standings_tactics' && (
          <div className="space-y-4">
            {!preMatch && <div className="card py-6 text-center text-slate-400">Chargement du classement et des tactiques…</div>}
            {preMatch?.standings && (
              <div className="card">
                <h2 className="flex items-center gap-2 text-lg font-semibold mb-3">
                  <FontAwesomeIcon icon={faTable} className="text-amber-400" />
                  Classement – {preMatch.standings.name}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-700">
                        <th className="text-left py-2">#</th>
                        <th className="text-left py-2">Club</th>
                        <th className="text-center py-2">Pts</th>
                        <th className="text-center py-2">J</th>
                        <th className="text-center py-2">G</th>
                        <th className="text-center py-2">N</th>
                        <th className="text-center py-2">P</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preMatch.standings.table.slice(0, 8).map((row) => (
                        <tr key={row.clubId} className="border-b border-slate-800/50 text-slate-200">
                          <td className="py-1.5">{row.position}</td>
                          <td className="py-1.5 font-medium">{row.clubName}</td>
                          <td className="text-center py-1.5">{row.points}</td>
                          <td className="text-center py-1.5">{row.played}</td>
                          <td className="text-center py-1.5">{row.wins}</td>
                          <td className="text-center py-1.5">{row.draws}</td>
                          <td className="text-center py-1.5">{row.losses}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="card">
              <h2 className="flex items-center gap-2 text-lg font-semibold mb-3">Tactiques sur le terrain</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium mb-2" style={{ color: homeColor }}>{meta.homeTeam.shortName} – {preMatch?.homeTactics?.formation ?? '4-3-3'}</div>
                  <div className="pre-match-pitch" style={{ minHeight: 160 }}>
                    {formationToSlots(preMatch?.homeTactics?.formation ?? '4-3-3').map((slot, i) => (
                      <div
                        key={i}
                        className="formation-slot home"
                        style={{ left: `${slot.x}%`, top: `${100 - slot.y}%` }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium mb-2" style={{ color: awayColor }}>{meta.awayTeam.shortName} – {preMatch?.awayTactics?.formation ?? '4-3-3'}</div>
                  <div className="pre-match-pitch" style={{ minHeight: 160 }}>
                    {formationToSlots(preMatch?.awayTactics?.formation ?? '4-3-3').map((slot, i) => (
                      <div
                        key={i}
                        className="formation-slot away"
                        style={{ left: `${100 - slot.x}%`, top: `${slot.y}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <button onClick={goNextPreMatchStep} className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-2">
                Suivant : Coachs & arbitre <FontAwesomeIcon icon={faChevronRight} />
              </button>
            </div>
          </div>
        )}

        {preMatchStep === 'coaches_referee' && (
          <div className="card space-y-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <FontAwesomeIcon icon={faUserTie} className="text-sky-400" />
              Coachs & arbitre
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl bg-slate-800/50 p-4 border border-slate-700/50">
                <div className="text-xs text-slate-500 mb-1">Domicile</div>
                <div className="font-medium text-slate-100">{preMatch?.homeCoach?.name ?? 'Manager'}</div>
                {preMatch?.homeCoach?.formation && <div className="text-xs text-slate-400">Formation : {preMatch.homeCoach.formation}</div>}
              </div>
              <div className="rounded-xl bg-amber-900/30 p-4 border border-amber-600/40 flex flex-col items-center justify-center">
                <FontAwesomeIcon icon={faBullhorn} className="text-amber-400 text-2xl mb-2" />
                <div className="font-medium text-amber-200">{preMatch?.referee?.name ?? 'Arbitre'}</div>
                <div className="text-xs text-slate-400">{preMatch?.referee?.style ?? 'balanced'}</div>
              </div>
              <div className="rounded-xl bg-slate-800/50 p-4 border border-slate-700/50">
                <div className="text-xs text-slate-500 mb-1">Extérieur</div>
                <div className="font-medium text-slate-100">{preMatch?.awayCoach?.name ?? 'Manager'}</div>
                {preMatch?.awayCoach?.formation && <div className="text-xs text-slate-400">Formation : {preMatch.awayCoach.formation}</div>}
              </div>
            </div>
            <button onClick={goNextPreMatchStep} className="w-full md:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-2">
              Coup d'envoi <FontAwesomeIcon icon={faFutbol} />
            </button>
          </div>
        )}

        {preMatchStep === 'kickoff' && (
          <div
            ref={kickoffRef}
            className="flex flex-col items-center justify-center py-20 rounded-2xl bg-gradient-to-b from-emerald-900/50 to-slate-900/90 border-2 border-emerald-500/50 shadow-lg shadow-emerald-500/20"
          >
            <FontAwesomeIcon icon={faFutbol} className="text-6xl text-emerald-400 mb-5 animate-pulse" />
            <div className="kickoff-title text-3xl font-bold text-white tracking-wide">Coup d'envoi !</div>
            <div className="kickoff-sub text-slate-300 mt-3 text-lg">Le match commence…</div>
          </div>
        )}

        {preMatchStep === 'live' && matchStarted && !state && (
          <div className="flex flex-col items-center justify-center gap-4 py-12">
            <div className="text-slate-300">Démarrage de la simulation…</div>
            <p className="text-sm text-slate-500">En attente du flux live.</p>
          </div>
        )}
      </div>
    );
  }

  if (matchStarted && preMatchStep === 'live' && !state) {
    return (
      <div className="page flex flex-col items-center justify-center gap-4 py-12">
        <div className="text-slate-300">Chargement du flux match…</div>
        <p className="text-sm text-slate-500">Connexion au live.</p>
      </div>
    );
  }

  // ---------- Match en direct (terrain 2D + commentaire + tactique) ----------
  const minutes = Math.floor((state?.matchTimeSeconds ?? 0) / 60);
  const isFulltime = state?.phase === 'fulltime';

  return (
    <div className="page match-page space-y-4">
      {isFulltime && (
        <div className="rounded-xl bg-amber-500/20 border border-amber-400/40 px-4 py-3 flex items-center justify-between gap-3">
          <span className="font-semibold text-amber-200">Fin du match</span>
          <Link to="/" className="text-sm font-medium text-amber-200 hover:text-amber-100 underline">Retour au tableau de bord</Link>
        </div>
      )}
      <div className="relative rounded-2xl shadow-2xl">
        <div ref={headerGlowRef} className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-400/40 opacity-0 blur-md" />
        <div ref={headerRef} className="relative rounded-2xl bg-gradient-to-r from-emerald-500/20 via-sky-500/10 to-indigo-500/20 p-[1px]">
          <div className="rounded-2xl bg-slate-950/95 px-4 py-4 md:px-6 md:py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-slate-400">Live match</div>
              <div className="flex items-center gap-2 text-lg md:text-2xl font-semibold">
                <span style={{ color: homeColor }}>{meta.homeTeam.shortName}</span>
                <span>{state?.score?.home ?? 0} - {state?.score?.away ?? 0}</span>
                <span style={{ color: awayColor }}>{meta.awayTeam.shortName}</span>
              </div>
              <div className="mt-1 flex items-center gap-3 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <FontAwesomeIcon icon={faStopwatch} className="text-amber-300" />
                  {minutes}' – {state?.phase ?? '-'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <FontAwesomeIcon icon={faFutbol} className="text-emerald-300" />
                  Status: {meta.status}
                </span>
              </div>
            </div>
            {!isFulltime && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setTacticsPanelOpen((o) => !o)}
                  className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium flex items-center gap-2"
                >
                  <FontAwesomeIcon icon={faProjectDiagram} /> Tactique
                </button>
                <button onClick={() => setPlaying((p) => !p)} className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm">
                  <FontAwesomeIcon icon={faPlay} className="mr-1" />
                  {playing ? 'Pause' : 'Reprendre'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-[2fr,1fr] gap-4">
        <div className="card">
          <h2 className="text-lg font-semibold mb-2">Terrain (2D)</h2>
          <div ref={pitchRef} className="pitch">
            {(state?.players ?? []).map((p) => {
              const isHome = p.teamId === meta.homeTeam.id;
              return (
                <div
                  key={p.id}
                  data-player-id={p.id}
                  className={`player ${isHome ? 'home-team' : 'away-team'} ${p.hasBall ? 'has-ball' : ''}`}
                  style={{ left: `${p.x}%`, top: `${100 - p.y}%` }}
                  title={`${p.number ?? ''} ${p.role ?? ''}`}
                >
                  {p.number ?? ''}
                </div>
              );
            })}
            <div
              data-role="ball"
              className="ball"
              style={{
                left: `${state?.ball?.x ?? 50}%`,
                top: `${100 - (state?.ball?.y ?? 50)}%`,
              }}
            />
          </div>
        </div>
        <div className="space-y-4">
          {tacticsPanelOpen && (
            <div className="card">
              <h2 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <FontAwesomeIcon icon={faProjectDiagram} className="text-sky-400" />
                Gestion tactique
              </h2>
              {tacticalMessage && (
                <p className="text-xs text-emerald-400 mb-2">{tacticalMessage}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => { setTacticalMessage(null); setSubstitutionOut(''); setSubstitutionIn(''); setSubstitutionModalOpen(true); }}
                  className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm flex items-center gap-2"
                >
                  <FontAwesomeIcon icon={faExchangeAlt} /> Remplacement
                </button>
                <button
                  onClick={() => { setTacticalMessage(null); setFormationModalOpen(true); }}
                  className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm flex items-center gap-2"
                >
                  <FontAwesomeIcon icon={faProjectDiagram} /> Changer formation
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">Les changements seront pris en compte à la prochaine pause de jeu.</p>
            </div>
          )}
          {substitutionModalOpen && matchId && meta && (
            <SubstitutionModal
              matchId={matchId}
              meta={meta}
              state={state}
              preMatch={preMatch}
              userClubId={userClubId}
              substitutionOut={substitutionOut}
              substitutionIn={substitutionIn}
              onOutChange={setSubstitutionOut}
              onInChange={setSubstitutionIn}
              onClose={() => setSubstitutionModalOpen(false)}
              onSuccess={(msg) => { setTacticalMessage(msg ?? null); setSubstitutionModalOpen(false); }}
            />
          )}
          {formationModalOpen && matchId && meta && (
            <FormationModal
              matchId={matchId}
              userClubId={userClubId}
              meta={meta}
              formationChoice={formationChoice}
              onChoiceChange={setFormationChoice}
              onClose={() => setFormationModalOpen(false)}
              onSuccess={(msg) => { setTacticalMessage(msg ?? null); setFormationModalOpen(false); }}
            />
          )}
          <div className="card">
            <h2>Commentaire</h2>
            <p ref={commentaryRef} className="text-sm text-slate-200 min-h-[2.5rem]">{state?.commentary ?? '-'}</p>
          </div>
          {preview && (
            <div className="card">
              <h2 className="text-sm font-semibold mb-1">Aperçu adversaire</h2>
              <p className="text-xs text-slate-400 mb-1">
                {preview.opponentName} – {preview.opponentFormation}, {preview.opponentStyle}
              </p>
              <div className="text-[0.7rem] text-slate-400">Form: {preview.opponentRecentForm.join(' ')}</div>
            </div>
          )}
          <div className="card">
            <h2 className="text-sm font-semibold mb-2">Possession</h2>
            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden mb-1">
              <div className="h-full bg-emerald-400" style={{ width: `${possession.home}%` }} />
            </div>
            <div className="flex justify-between text-[0.65rem] text-slate-300">
              <span style={{ color: homeColor }}>{meta.homeTeam.shortName} {possession.home}%</span>
              <span style={{ color: awayColor }}>{possession.away}% {meta.awayTeam.shortName}</span>
            </div>
          </div>
          <div className="card">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FontAwesomeIcon icon={faTimeline} className="text-sky-400" />
              Événements récents
            </h2>
            {events.length === 0 ? (
              <p className="text-xs text-slate-400">Aucun événement clé pour l'instant.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {events.map((e) => (
                  <li key={e.id} className="flex justify-between">
                    <span>{e.minute}' – {e.type}</span>
                    <span className="text-slate-400">{e.teamId}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
