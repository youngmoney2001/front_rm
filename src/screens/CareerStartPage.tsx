import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, CareerSummary, LeagueCatalogEntry, StartCareerRequest } from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFlag, faPlay, faTrophy } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const CareerStartPage = () => {
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [profile] = useState(() => {
    try {
      const raw = localStorage.getItem('coach_profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [form, setForm] = useState<StartCareerRequest>({
    seasonYear: 2025,
    leagueId: undefined,
    clubId: undefined
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'existing' | 'custom'>('existing');
  const [catalog, setCatalog] = useState<LeagueCatalogEntry[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<LeagueCatalogEntry | null>(null);
  const [selectedClub, setSelectedClub] = useState<{ name: string; city?: string | null } | null>(
    null
  );
  const [selectedCountry, setSelectedCountry] = useState<string>('all');

  const [customClubName, setCustomClubName] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [customCountry, setCustomCountry] = useState('');

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const { data } = await api.get<LeagueCatalogEntry[]>('/leagues/catalog');
        setCatalog(data);
        if (data.length > 0) {
          const firstCountry = data[0].country ?? 'all';
          setSelectedCountry(firstCountry);
          setSelectedLeague(data[0]);
          setForm((f) => ({ ...f, leagueId: data[0].id }));
        }
      } catch (err) {
        console.error(err);
        setCatalog([]);
      }
    };
    loadCatalog();
  }, []);

  useEffect(() => {
    if (cardRef.current) {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 16,
        duration: 0.4,
        ease: 'power2.out'
      });
    }
  }, []);

  const updateField = <K extends keyof StartCareerRequest>(key: K, value: StartCareerRequest[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const countryOptions = Array.from(
    new Set(catalog.map((lg) => lg.country).filter((c): c is string => Boolean(c)))
  ).sort((a, b) => a.localeCompare(b));

  const visibleLeagues =
    selectedCountry === 'all'
      ? catalog
      : catalog.filter((lg) => (lg.country ?? 'Unknown') === selectedCountry);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!profile) {
      setError('Please create your coach profile before starting a career.');
      return;
    }
    if (mode === 'existing' && !selectedClub) {
      setError('Please select a club before starting your career.');
      return;
    }
    if (mode === 'custom' && !customClubName.trim()) {
      setError('Please enter a custom club name.');
      return;
    }
    setLoading(true);
    try {
      const payload: StartCareerRequest = {
        ...form,
        leagueId: selectedLeague?.id ?? form.leagueId,
        clubId: null,
        clubName: mode === 'existing' ? selectedClub?.name ?? null : null,
        clubCity: mode === 'existing' ? selectedClub?.city ?? null : null,
        clubCountry: mode === 'existing' ? selectedLeague?.country ?? null : null,
        clubCountryCode: mode === 'existing' ? selectedLeague?.countryCode ?? null : null,
        coachName: profile?.name ?? null,
        coachNationality: profile?.nationality ?? null,
        coachAge: profile?.age ?? null,
        coachAvatar: profile?.avatar ?? null,
        coachExperience: profile?.experience ?? null,
        coachStyle: profile?.style ?? null,
        coachFormation: profile?.formation ?? null,
        coachPhilosophy: profile?.philosophy ?? null,
        coachTraits: profile?.traits ?? null,
        customClubName: mode === 'custom' && customClubName ? customClubName : null,
        customClubCity: mode === 'custom' && customCity ? customCity : null,
        customClubCountry: mode === 'custom' && customCountry ? customCountry : null,
        customClubCountryCode: mode === 'custom' && customCountry ? customCountry : null
      };
      await api.post<CareerSummary>('/career/start', payload);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Unable to start career. Please check your inputs or try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page min-h-screen flex items-center justify-center relative overflow-hidden">
      
      <div
        ref={cardRef}
        className="relative z-10 w-full max-w-xl rounded-2xl bg-gradient-to-r from-emerald-500/20 via-sky-500/10 to-cyan-500/20 p-[1px] shadow-2xl"
      >
        <div className="rounded-2xl bg-slate-950/95 p-5 md:p-6 space-y-4">
          {profile ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300">
              <div className="text-[0.65rem] uppercase tracking-[0.25em] text-slate-400">
                Coach profile
              </div>
              <div className="mt-1 font-semibold text-slate-100">
                {profile.name || 'Unnamed coach'}
              </div>
              <div className="text-slate-400">
                {profile.nationality || 'Unknown'}{profile.age ? ` · ${profile.age} yrs` : ''}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-center justify-between gap-2">
              <span>Create your coach profile before selecting a club.</span>
              <button
                type="button"
                onClick={() => navigate('/career/profile')}
                className="rounded-full bg-amber-400/90 px-3 py-1 text-[0.65rem] font-semibold text-slate-950"
              >
                Create profile
              </button>
            </div>
          )}
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-slate-400">
              New career
            </div>
            <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2 text-slate-50">
              <FontAwesomeIcon icon={faFlag} className="text-emerald-400" />
              Start your journey
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Choose your starting season, league and club. You can later manage squad,
              tactics, finances and more from the dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`px-3 py-1 rounded-full border ${
                  mode === 'existing'
                    ? 'bg-emerald-500/90 border-emerald-400 text-slate-950'
                    : 'bg-slate-900 border-slate-700 text-slate-200'
                }`}
              >
                Coach existing club
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`px-3 py-1 rounded-full border ${
                  mode === 'custom'
                    ? 'bg-sky-500/90 border-sky-400 text-slate-950'
                    : 'bg-slate-900 border-slate-700 text-slate-200'
                }`}
              >
                Create custom club
              </button>
            </div>
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-wide text-slate-400">
                League & club
              </div>
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div className="flex flex-col gap-1">
                  <label className="text-xs uppercase tracking-wide text-slate-400">
                    Country
                  </label>
                  <select
                    title='mm'
                    value={selectedCountry}
                    onChange={(e) => {
                      const nextCountry = e.target.value;
                      setSelectedCountry(nextCountry);
                      const leagues =
                        nextCountry === 'all'
                          ? catalog
                          : catalog.filter((lg) => (lg.country ?? 'Unknown') === nextCountry);
                      const firstLeague = leagues[0] ?? null;
                      setSelectedLeague(firstLeague);
                      setSelectedClub(null);
                      setForm((f) => ({ ...f, leagueId: firstLeague?.id }));
                    }}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                  >
                    <option value="all">All countries</option>
                    {countryOptions.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs uppercase tracking-wide text-slate-400">
                    League
                  </label>
                  <select
                    title='mm'
                    value={selectedLeague?.id ?? ''}
                    onChange={(e) => {
                      const league = visibleLeagues.find((lg) => lg.id === e.target.value) || null;
                      setSelectedLeague(league);
                      setSelectedClub(null);
                      setForm((f) => ({ ...f, leagueId: league?.id }));
                    }}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                  >
                    {visibleLeagues.map((lg) => (
                      <option key={lg.id} value={lg.id}>
                        {lg.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs uppercase tracking-wide text-slate-400">
                    Club
                  </label>
                  <select
                    title='mm'
                    value={selectedClub?.name ?? ''}
                    onChange={(e) => {
                      const club =
                        selectedLeague?.clubs.find((c) => c.name === e.target.value) || null;
                      setSelectedClub(club);
                    }}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                  >
                    <option value="">Select a club</option>
                    {selectedLeague?.clubs.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="text-[0.7rem] text-slate-500">
                League list and clubs are loaded from the backend catalog.
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 text-sm">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Season year
                </label>
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={form.seasonYear}
                  title="year"
                  onChange={(e) => updateField('seasonYear', Number(e.target.value))}
                  className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1 text-sm">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  League id
                </label>
                <input
                  type="text"
                  value={selectedLeague?.id ?? form.leagueId ?? ''}
                  onChange={(e) => updateField('leagueId', e.target.value)}
                  placeholder="en_premier_league"
                  className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                />
                <span className="text-[0.7rem] text-slate-500">
                  Internal league identifier (e.g. en_premier_league).
                </span>
              </div>
            </div>

            {mode === 'custom' && (
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div className="flex flex-col gap-1">
                  <label className="text-xs uppercase tracking-wide text-slate-400">
                    Club name
                  </label>
                  <input
                    type="text"
                    value={customClubName}
                    onChange={(e) => setCustomClubName(e.target.value)}
                    placeholder="Your custom club"
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs uppercase tracking-wide text-slate-400">
                    City
                  </label>
                  <input
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="City"
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs uppercase tracking-wide text-slate-400">
                    Country
                  </label>
                  <input
                    type="text"
                    value={customCountry}
                    onChange={(e) => setCustomCountry(e.target.value)}
                    placeholder="Country"
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 text-sm"
                  />
                </div>
                <div className="text-[0.7rem] text-slate-500 md:col-span-2">
                  Custom club details are currently cosmetic in the UI; the engine still uses the
                  league and club identifiers configured in StartCareerRequest.
                </div>
              </div>
            )}

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex items-center justify-between pt-1">
              <div className="inline-flex items-center gap-2 text-xs text-slate-400">
                <FontAwesomeIcon icon={faTrophy} className="text-amber-300" />
                <span>Career progress and trophies will be tracked from this point.</span>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500/90 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faPlay} />
                {loading ? 'Starting...' : 'Start career'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

