import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChartLine,
  faFutbol,
  faShieldHalved,
  faUsers,
  faWandMagicSparkles,
  faFolderOpen,
} from '@fortawesome/free-solid-svg-icons';
import {
  api,
  SimpleResult,
  CareerListResponse,
  CareerListItem,
} from '../api/client';

export const LandingPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [careers, setCareers] = useState<CareerListItem[]>([]);
  const [showCareerList, setShowCareerList] = useState(false);

  const openLoadCareer = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      setShowCareerList(false);
      const res = await api.get<CareerListResponse>('/career/list');
      const list = res.data?.careers ?? [];
      setCareers(list);
      if (list.length === 0) {
        setLoadError('Aucune carrière sauvegardée.');
      } else {
        setShowCareerList(true);
      }
    } catch {
      setLoadError('Impossible de charger la liste des carrières.');
    } finally {
      setLoading(false);
    }
  };

  const loadCareer = async (gameId: string) => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await api.post<SimpleResult>('/career/load', { gameId });
      if (res.data.success) {
        setShowCareerList(false);
        navigate('/dashboard');
      } else {
        setLoadError('Échec du chargement de la carrière.');
      }
    } catch {
      setLoadError('Impossible de charger la carrière.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (iso: string) => {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.28),_transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_left,_rgba(16,185,129,0.2),_transparent_50%)]" />
        <div className="absolute right-0 top-0 h-64 w-64 -translate-y-1/2 translate-x-1/3 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-72 w-72 -translate-x-1/3 translate-y-1/3 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-6 py-16 md:py-24">
          <nav className="flex items-center justify-between text-xs text-slate-400">
            <div className="font-semibold tracking-[0.35em] text-slate-200">
              YAZZI FM
            </div>
            <div className="flex gap-6">
              <span className="uppercase tracking-[0.25em]">Career</span>
              <span className="uppercase tracking-[0.25em]">Tactics</span>
              <span className="uppercase tracking-[0.25em]">Media</span>
            </div>
          </nav>

          <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1 text-[0.65rem] uppercase tracking-[0.35em] text-slate-400">
                <FontAwesomeIcon icon={faWandMagicSparkles} />
                Modern football management
              </div>
              <h1 className="text-4xl md:text-6xl font-semibold leading-tight">
                Command the touchline with
                <span className="block bg-gradient-to-r from-sky-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                  cinematic matchday control.
                </span>
              </h1>
              <p className="max-w-xl text-sm md:text-base text-slate-300">
                Balance tactics, finances, and squad morale with real-time
                storytelling. Turn raw data into decisive match moments while
                the board and fans react to every call you make.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/career/profile"
                  className="rounded-full bg-emerald-400/90 px-6 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Start a new career
                </Link>
                <button
                  type="button"
                  onClick={openLoadCareer}
                  disabled={loading}
                  className="rounded-full border border-slate-700 px-6 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 disabled:opacity-60"
                >
                  {loading ? 'Chargement...' : 'Charger une carrière'}
                </button>
                <Link
                  to="/dashboard"
                  className="rounded-full border border-slate-700 px-6 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500"
                >
                  Tableau de bord
                </Link>
              </div>
              {loadError && (
                <div className="text-[0.7rem] text-amber-300">{loadError}</div>
              )}
              {showCareerList && careers.length > 0 && (
                <div className="mt-3 rounded-xl border border-slate-700 bg-slate-900/80 p-3 max-h-64 overflow-y-auto">
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                    <FontAwesomeIcon icon={faFolderOpen} />
                    <span>Sélectionnez la carrière à charger</span>
                  </div>
                  <ul className="space-y-1">
                    {careers.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => loadCareer(c.id)}
                          disabled={loading}
                          className="w-full text-left rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-700/60 transition flex items-center justify-between gap-2"
                        >
                          <span className="truncate">
                            {c.clubName || c.clubId || 'Carrière'}
                            {' · '}
                            Saison {c.seasonYear}-{c.seasonYear + 1}
                          </span>
                          <span className="text-slate-500 shrink-0">
                            {formatDate(c.updatedAt)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3 text-xs text-slate-300">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
                  <div className="text-[0.6rem] uppercase tracking-[0.25em] text-slate-400">
                    Live data
                  </div>
                  <div className="mt-1 text-sm font-semibold">60+ metrics</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
                  <div className="text-[0.6rem] uppercase tracking-[0.25em] text-slate-400">
                    Squad mood
                  </div>
                  <div className="mt-1 text-sm font-semibold">Board & fan sync</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
                  <div className="text-[0.6rem] uppercase tracking-[0.25em] text-slate-400">
                    Matchday
                  </div>
                  <div className="mt-1 text-sm font-semibold">Storyline engine</div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 rounded-[32px] bg-gradient-to-br from-sky-500/20 via-emerald-500/10 to-cyan-500/20 blur-xl" />
              <div className="relative rounded-[28px] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-[0.3em] text-slate-400">
                      Matchday hub
                    </div>
                    <div className="mt-1 text-xl font-semibold">Derby night</div>
                  </div>
                  <div className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-[0.65rem] uppercase text-slate-300">
                    Live
                  </div>
                </div>

                <div className="mt-6 grid gap-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-center gap-3">
                      <FontAwesomeIcon icon={faFutbol} className="text-emerald-300" />
                      <div>
                        <div className="text-sm font-semibold">Match immersion</div>
                        <div className="text-xs text-slate-400">
                          Narrative summaries and key moments after every fixture.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-center gap-3">
                      <FontAwesomeIcon icon={faUsers} className="text-sky-300" />
                      <div>
                        <div className="text-sm font-semibold">Human squad</div>
                        <div className="text-xs text-slate-400">
                          Player issues, morale spikes, and contract pressure.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-center gap-3">
                      <FontAwesomeIcon icon={faChartLine} className="text-amber-300" />
                      <div>
                        <div className="text-sm font-semibold">Smart finances</div>
                        <div className="text-xs text-slate-400">
                          Forecast budgets, wage bill, and compliance trends.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-center gap-3">
                      <FontAwesomeIcon icon={faShieldHalved} className="text-cyan-300" />
                      <div>
                        <div className="text-sm font-semibold">Board & fans</div>
                        <div className="text-xs text-slate-400">
                          Inbox feedback loops that shape the narrative.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3 text-xs text-slate-300">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              Daily training planning, injury load, and recovery insights.
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              Tactical sliders with clear visual feedback and live previews.
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              Match previews, scouting intel, and live match center.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
