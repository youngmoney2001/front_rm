import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faArrowRight, faShieldHalved, faFutbol } from '@fortawesome/free-solid-svg-icons';

const PROFILE_KEY = 'coach_profile';

export const CareerProfilePage = () => {
  const navigate = useNavigate();
  const stored = useMemo(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const [name, setName] = useState<string>(stored?.name ?? '');
  const [nationality, setNationality] = useState<string>(stored?.nationality ?? '');
  const [age, setAge] = useState<string>(stored?.age ?? '');
  const [avatar, setAvatar] = useState<string>(stored?.avatar ?? 'classic');
  const [experience, setExperience] = useState<string>(stored?.experience ?? 'rookie');
  const [style, setStyle] = useState<string>(stored?.style ?? 'balanced');
  const [formation, setFormation] = useState<string>(stored?.formation ?? '4-3-3');
  const [philosophy, setPhilosophy] = useState<string>(stored?.philosophy ?? 'development');
  const [traits, setTraits] = useState<string[]>(stored?.traits ?? []);

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      nationality: nationality.trim(),
      age: age.trim(),
      avatar,
      experience,
      style,
      formation,
      philosophy,
      traits
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(payload));
    navigate('/career/new');
  };

  const toggleTrait = (value: string) => {
    setTraits((prev) =>
      prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]
    );
  };

  return (
    <div className="page min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.18),_transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_left,_rgba(16,185,129,0.16),_transparent_50%)]" />
        <div className="absolute right-0 top-0 h-56 w-56 -translate-y-1/2 translate-x-1/3 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-64 w-64 -translate-x-1/3 translate-y-1/3 rounded-full bg-sky-500/20 blur-3xl" />
      </div>

      <form
        onSubmit={handleContinue}
        className="relative z-10 w-full max-w-lg rounded-2xl bg-slate-950/95 p-6 shadow-2xl border border-slate-800"
      >
        <div className="text-xs uppercase tracking-[0.3em] text-slate-400">
          Coach profile
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-50 flex items-center gap-2">
          <FontAwesomeIcon icon={faUser} className="text-emerald-400" />
          Create your manager
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Set your coach identity before selecting a club.
        </p>

        <div className="mt-6 space-y-4 text-sm">
          <div className="grid gap-3 md:grid-cols-[120px_1fr] items-center">
            <div className="text-xs uppercase tracking-wide text-slate-400">Avatar</div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'classic', label: 'Classic' },
                { id: 'modern', label: 'Modern' },
                { id: 'tactician', label: 'Tactician' },
                { id: 'motivator', label: 'Motivator' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvatar(opt.id)}
                  className={`rounded-full px-3 py-1 text-xs border ${
                    avatar === opt.id
                      ? 'bg-emerald-400/90 text-slate-950 border-emerald-300'
                      : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs uppercase tracking-wide text-slate-400">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your coach name"
              className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-100"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs uppercase tracking-wide text-slate-400">Nationality</label>
            <input
              type="text"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              placeholder="Country or code (FR, ES, etc.)"
              className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-100"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs uppercase tracking-wide text-slate-400">Age</label>
            <input
              type="number"
              min={18}
              max={80}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Age"
              className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-100"
            />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs uppercase tracking-wide text-slate-400">
                Experience level
              </label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-100"
              >
                <option value="rookie">Rookie</option>
                <option value="pro">Pro</option>
                <option value="veteran">Veteran</option>
                <option value="legend">Legend</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs uppercase tracking-wide text-slate-400">
                Preferred formation
              </label>
              <select
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
                className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-slate-100"
              >
                <option value="4-3-3">4-3-3</option>
                <option value="4-2-3-1">4-2-3-1</option>
                <option value="3-5-2">3-5-2</option>
                <option value="4-4-2">4-4-2</option>
                <option value="5-3-2">5-3-2</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3 space-y-2">
              <div className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2">
                <FontAwesomeIcon icon={faFutbol} className="text-emerald-300" />
                Play style
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'balanced', label: 'Balanced' },
                  { id: 'possession', label: 'Possession' },
                  { id: 'counter', label: 'Counter' },
                  { id: 'pressing', label: 'High press' },
                  { id: 'direct', label: 'Direct' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStyle(opt.id)}
                    className={`rounded-full px-3 py-1 text-xs border ${
                      style === opt.id
                        ? 'bg-sky-400/90 text-slate-950 border-sky-300'
                        : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3 space-y-2">
              <div className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2">
                <FontAwesomeIcon icon={faShieldHalved} className="text-cyan-300" />
                Philosophy
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'development', label: 'Youth focus' },
                  { id: 'winning', label: 'Win now' },
                  { id: 'rebuild', label: 'Rebuild' },
                  { id: 'underdog', label: 'Underdog' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPhilosophy(opt.id)}
                    className={`rounded-full px-3 py-1 text-xs border ${
                      philosophy === opt.id
                        ? 'bg-emerald-400/90 text-slate-950 border-emerald-300'
                        : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3 space-y-2">
            <div className="text-xs uppercase tracking-wide text-slate-400">Traits</div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'man_manager', label: 'Man manager' },
                { id: 'data_driven', label: 'Data driven' },
                { id: 'motivator', label: 'Motivator' },
                { id: 'tactician', label: 'Tactician' },
                { id: 'risk_taker', label: 'Risk taker' }
              ].map((opt) => {
                const active = traits.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleTrait(opt.id)}
                    className={`rounded-full px-3 py-1 text-xs border ${
                      active
                        ? 'bg-amber-300/90 text-slate-950 border-amber-200'
                        : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500/90 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            Continue
            <FontAwesomeIcon icon={faArrowRight} />
          </button>
        </div>
      </form>
    </div>
  );
};
