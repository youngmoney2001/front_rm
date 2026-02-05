import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  CareerSummary,
  TacticsResponse,
  TacticsUpdateRequest,
  TacticalReportResponse,
  TacticsAnalysisResponse,
  FormationSlotsResponse,
  SquadResponse,
  SquadPlayer,
  FormationSlotOut
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowsLeftRight,
  faArrowsUpDown,
  faBolt,
  faBullseye,
  faFire,
  faShield,
  faGaugeHigh,
  faFutbol,
  faCircleDot,
  faChartLine,
  faUsers,
  faFutbolBall
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

const FORMATION_OPTIONS = ['4-3-3', '4-2-3-1', '4-4-2', '4-4-2_diamond', '4-3-3_defensive', '3-5-2', '5-3-2'];
const STYLE_OPTIONS = [
  { value: 'possession', label: 'Possession' },
  { value: 'counter', label: 'Contre-attaque' },
  { value: 'pressing', label: 'Pressing haut' },
  { value: 'direct', label: 'Jeu direct' },
  { value: 'balanced', label: 'Équilibré' }
];
const MENTALITY_OPTIONS = [
  { value: 'cautious', label: 'Prudent' },
  { value: 'balanced', label: 'Équilibré' },
  { value: 'attacking', label: 'Offensif' },
  { value: 'very_attacking', label: 'Très offensif' }
];

/** Normalise position API vers code court pour matching. */
function normalisePosition(pos: string | null | undefined): string {
  if (!pos) return '';
  const p = pos.toUpperCase().replace(/\s+/g, '');
  const map: Record<string, string> = {
    GK: 'GK', GOALKEEPER: 'GK',
    CB: 'CB', CENTREBACK: 'CB', CENTERBACK: 'CB',
    LB: 'LB', LEFTBACK: 'LB', LWB: 'LWB',
    RB: 'RB', RIGHTBACK: 'RB', RWB: 'RWB',
    CDM: 'CDM', DM: 'CDM', DEFENSIVEMIDFIELD: 'CDM',
    CM: 'CM', CENTRALMIDFIELD: 'CM', CENTREMIDFIELD: 'CM',
    CAM: 'CAM', AM: 'AM', ATTACKINGMIDFIELD: 'CAM',
    LM: 'LM', RM: 'RM', LEFTMIDFIELD: 'LM', RIGHTMIDFIELD: 'RM',
    LW: 'LW', RW: 'RW', LEFTWING: 'LW', RIGHTWING: 'RW', LF: 'LW', RF: 'RW', WINGER: 'LW',
    ST: 'ST', CF: 'CF', STRIKER: 'ST', FORWARD: 'ST', CENTREFORWARD: 'CF',
  };
  return map[p] || p.slice(0, 2);
}

/** Assigne les joueurs aux slots par position puis overall. */
function assignLineup(
  slots: FormationSlotOut[],
  players: SquadPlayer[]
): { slotIndex: number; player: SquadPlayer }[] {
  const assigned: { slotIndex: number; player: SquadPlayer }[] = [];
  const used = new Set<string>();
  const sorted = [...players].sort((a, b) => (b.overall ?? 0) - (a.overall ?? 0));

  for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
    const slotPos = normalisePosition(slots[slotIndex].position);
    const candidates = sorted.filter((p) => !used.has(p.id) && normalisePosition(p.position) === slotPos);
    if (candidates.length === 0) {
      const anyCandidates = sorted.filter((p) => !used.has(p.id));
      if (anyCandidates.length > 0) {
        const fallback = anyCandidates[0];
        used.add(fallback.id);
        assigned.push({ slotIndex, player: fallback });
      }
      continue;
    }
    const best = candidates[0];
    used.add(best.id);
    assigned.push({ slotIndex, player: best });
  }
  return assigned;
}

export const TacticsPage = () => {
  const [tactics, setTactics] = useState<TacticsResponse | null>(null);
  const [pending, setPending] = useState<TacticsUpdateRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<TacticalReportResponse | null>(null);
  const [analysis, setAnalysis] = useState<TacticsAnalysisResponse | null>(null);
  const [formationSlots, setFormationSlots] = useState<FormationSlotsResponse | null>(null);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [selectedFormation, setSelectedFormation] = useState<string>('4-3-3');
  const [selectedStyle, setSelectedStyle] = useState<string>('balanced');
  const [selectedMentality, setSelectedMentality] = useState<string>('balanced');
  const cardRef = useRef<HTMLDivElement | null>(null);
  const saveMsgRef = useRef<HTMLDivElement | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);
  const [editingJerseyPlayerId, setEditingJerseyPlayerId] = useState<string | null>(null);
  const [editingJerseyValue, setEditingJerseyValue] = useState<string>('');

  useEffect(() => {
    const stored = localStorage.getItem('onboarding_progress');
    let parsed = { squadVisited: false, tacticsVisited: true, nextMatchReady: false };
    if (stored) {
      try {
        parsed = { ...parsed, ...JSON.parse(stored), tacticsVisited: true };
      } catch {
        parsed = { squadVisited: false, tacticsVisited: true, nextMatchReady: false };
      }
    }
    localStorage.setItem('onboarding_progress', JSON.stringify(parsed));

    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const tacticsRes = await api.get<TacticsResponse>('/tactics');
      const formation = tacticsRes.data.formation || '4-3-3';
      const [reportRes, analysisRes, slotsRes, squadRes] = await Promise.all([
        api.get<TacticalReportResponse>('/tactics/report').catch(() => ({ data: null })),
        api.get<TacticsAnalysisResponse>('/tactics/analysis').catch(() => ({ data: null })),
        api.get<FormationSlotsResponse>(`/tactics/formation-slots?formation=${encodeURIComponent(formation)}`).catch(() => ({ data: null })),
        api.get<SquadResponse>('/squad').catch(() => ({ data: { players: [] } }))
      ]);
      setTactics(tacticsRes.data);
      setSelectedFormation(formation);
      setSelectedStyle(tacticsRes.data.style || 'balanced');
      setSelectedMentality(tacticsRes.data.mentality || 'balanced');
      setReport(reportRes.data ?? null);
      setAnalysis(analysisRes.data ?? null);
      setFormationSlots(slotsRes.data ?? null);
      setSquad(squadRes.data?.players ?? []);
      setPending({
        formation: formation,
        mentality: tacticsRes.data.mentality || 'balanced',
        style: tacticsRes.data.style || 'balanced',
        pressingIntensity: tacticsRes.data.pressingIntensity ?? 50,
        defensiveLineHeight: tacticsRes.data.defensiveLineHeight ?? 50,
        width: tacticsRes.data.width ?? 50,
        tempo: tacticsRes.data.tempo ?? 50,
        passingRisk: tacticsRes.data.passingRisk ?? 50
      });
    };
    load().catch(console.error);
  }, []);

  const refreshFormationSlots = async (formation: string) => {
    try {
      const res = await api.get<FormationSlotsResponse>(`/tactics/formation-slots?formation=${encodeURIComponent(formation)}`);
      setFormationSlots(res.data);
    } catch {
      setFormationSlots(null);
    }
  };

  useEffect(() => {
    if (selectedFormation && (!formationSlots || formationSlots.formation !== selectedFormation)) {
      refreshFormationSlots(selectedFormation);
    }
  }, [selectedFormation]);

  const onFormationChange = (newFormation: string) => {
    setSelectedFormation(newFormation);
    setFormationSlots(null);
    setPending((p) => (p ? { ...p, formation: newFormation } : p));
  };

  useEffect(() => {
    if (cardRef.current) {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.3,
        ease: 'power2.out'
      });
    }
  }, [tactics]);

  const qualitative = useMemo(() => {
    if (!pending) {
      return {
        pressing: 'Standard press',
        line: 'Mid block',
        width: 'Balanced width',
        tempo: 'Balanced tempo',
        risk: 'Mixed risk'
      };
    }
    const label = (value: number, low: string, mid: string, high: string) => {
      if (value <= 33) return low;
      if (value >= 67) return high;
      return mid;
    };
    return {
      pressing: label(pending.pressingIntensity ?? 50, 'Passive press', 'Standard press', 'Aggressive press'),
      line: label(
        pending.defensiveLineHeight ?? 50,
        'Deep block',
        'Mid block',
        'High defensive line'
      ),
      width: label(pending.width ?? 50, 'Narrow shape', 'Balanced width', 'Very wide'),
      tempo: label(pending.tempo ?? 50, 'Patient build-up', 'Balanced tempo', 'Very high tempo'),
      risk: label(
        pending.passingRisk ?? 50,
        'Safe passing',
        'Mixed risk',
        'High-risk, vertical passes'
      )
    };
  }, [pending]);

  const intensityScore = useMemo(() => {
    if (!pending) return 0;
    const p = pending.pressingIntensity ?? 50;
    const t = pending.tempo ?? 50;
    return Math.max(0, Math.min(1, (p + t) / 200));
  }, [pending]);

  const pitchPreview = useMemo(() => {
    if (!pending) return { lineY: 60, lineWidth: 60 };
    const def = pending.defensiveLineHeight ?? 50; // 0 = très bas, 100 = très haut
    const w = pending.width ?? 50;
    const lineY = 80 - (def / 100) * 40; // entre 40 et 80
    const lineWidth = 40 + (w / 100) * 40; // entre 40 et 80
    return { lineY, lineWidth };
  }, [pending]);

  const hasUnsavedChanges = useMemo(() => {
    if (!tactics || !pending) return false;
    return (
      (tactics.formation ?? '4-3-3') !== (pending.formation ?? selectedFormation) ||
      (tactics.mentality ?? 'balanced') !== (pending.mentality ?? selectedMentality) ||
      (tactics.style ?? 'balanced') !== (pending.style ?? selectedStyle) ||
      (tactics.pressingIntensity ?? 50) !== (pending.pressingIntensity ?? 50) ||
      (tactics.defensiveLineHeight ?? 50) !== (pending.defensiveLineHeight ?? 50) ||
      (tactics.width ?? 50) !== (pending.width ?? 50) ||
      (tactics.tempo ?? 50) !== (pending.tempo ?? 50) ||
      (tactics.passingRisk ?? 50) !== (pending.passingRisk ?? 50)
    );
  }, [tactics, pending, selectedFormation, selectedMentality, selectedStyle]);

  const { starters, substitutes } = useMemo(() => {
    const slots = formationSlots?.slots ?? [];
    const assigned = assignLineup(slots, squad);
    const starterIds = new Set(assigned.map((a) => a.player.id));
    const subs = squad.filter((p) => !starterIds.has(p.id));
    return {
      starters: assigned,
      substitutes: subs
    };
  }, [formationSlots?.slots, squad]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock tactics data.</div>
      </div>
    );
  }

  if (!tactics || !pending) return <div className="page">Loading tactics...</div>;

  const updateField = (field: keyof TacticsUpdateRequest, value: number) => {
    setPending((p) => (p ? { ...p, [field]: value } : p));
  };

  const save = async () => {
    if (!pending) return;
    try {
      setSaving(true);
      const payload = {
        ...pending,
        formation: selectedFormation,
        mentality: selectedMentality,
        style: selectedStyle
      };
      const res = await api.post<TacticsResponse>('/tactics', payload);
      setTactics(res.data);
      setSaveMessage('Tactics updated');
      if (saveMsgRef.current) {
        gsap.fromTo(
          saveMsgRef.current,
          { opacity: 0, y: -4 },
          { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset: 'deep_block' | 'balanced' | 'gegenpress' | 'all_out_attack') => {
    if (!pending) return;
    let next: TacticsUpdateRequest;
    switch (preset) {
      case 'deep_block':
        next = {
          pressingIntensity: 25,
          defensiveLineHeight: 20,
          width: 45,
          tempo: 40,
          passingRisk: 35
        };
        break;
      case 'balanced':
        next = {
          pressingIntensity: 50,
          defensiveLineHeight: 50,
          width: 50,
          tempo: 50,
          passingRisk: 50
        };
        break;
      case 'gegenpress':
        next = {
          pressingIntensity: 90,
          defensiveLineHeight: 70,
          width: 60,
          tempo: 80,
          passingRisk: 65
        };
        break;
      case 'all_out_attack':
        next = {
          pressingIntensity: 80,
          defensiveLineHeight: 75,
          width: 70,
          tempo: 90,
          passingRisk: 80
        };
        break;
    }
    setPending(next);
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.98 },
        { scale: 1, duration: 0.18, ease: 'power1.out' }
      );
    }
  };

  return (
    <div className="page space-y-4">
      <div
        ref={cardRef}
        className="rounded-2xl bg-gradient-to-r from-indigo-500/20 via-sky-500/10 to-emerald-500/20 p-[1px] shadow-2xl"
      >
        <div className="rounded-2xl bg-slate-950/95 p-4 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-slate-400">Tactical identity</div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Formation {tactics.formation}</h1>
            <p className="mt-1 text-sm text-slate-300">
              Change style and mentality below, then Save tactics.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-slate-400">Style</span>
                <select
                  value={selectedStyle}
                  onChange={(e) => {
                    setSelectedStyle(e.target.value);
                    setPending((p) => (p ? { ...p, style: e.target.value } : p));
                  }}
                  className="rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-2 py-1 text-xs"
                >
                  {STYLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-slate-400">Mentality</span>
                <select
                  value={selectedMentality}
                  onChange={(e) => {
                    setSelectedMentality(e.target.value);
                    setPending((p) => (p ? { ...p, mentality: e.target.value } : p));
                  }}
                  className="rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-2 py-1 text-xs"
                >
                  {MENTALITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 text-[0.7rem]">
              <FontAwesomeIcon
                icon={faCircleDot}
                className={hasUnsavedChanges ? 'text-amber-300' : 'text-emerald-400'}
              />
              <span className="uppercase tracking-wide text-slate-400">
                {hasUnsavedChanges ? 'Unsaved changes' : 'Up to date'}
              </span>
              {hasUnsavedChanges && (
                <button
                  className="ml-2 px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-[0.65rem]"
                  onClick={() => {
                    if (!tactics) return;
                    setSelectedFormation(tactics.formation ?? '4-3-3');
                    setSelectedStyle(tactics.style ?? 'balanced');
                    setSelectedMentality(tactics.mentality ?? 'balanced');
                    setFormationSlots(null);
                    setPending({
                      formation: tactics.formation ?? '4-3-3',
                      mentality: tactics.mentality ?? 'balanced',
                      style: tactics.style ?? 'balanced',
                      pressingIntensity: tactics.pressingIntensity ?? 50,
                      defensiveLineHeight: tactics.defensiveLineHeight ?? 50,
                      width: tactics.width ?? 50,
                      tempo: tactics.tempo ?? 50,
                      passingRisk: tactics.passingRisk ?? 50
                    });
                  }}
                >
                  Reset to saved
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 justify-end text-[0.7rem] text-slate-300">
              <span className="px-2 py-0.5 rounded-full bg-slate-900/70 border border-slate-700">
                {qualitative.pressing}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-900/70 border border-slate-700">
                {qualitative.line}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                  style={{ width: `${Math.round(intensityScore * 100)}%` }}
                />
              </div>
              <FontAwesomeIcon icon={faGaugeHigh} className="text-amber-300" />
              <button
                disabled={saving}
                onClick={save}
                className="ml-2 text-xs px-3 py-1 rounded-full bg-emerald-500/90 text-slate-950 hover:bg-emerald-400 transition-colors"
              >
                {saving ? 'Saving...' : 'Save tactics'}
              </button>
            </div>
            <div
              ref={saveMsgRef}
              className="text-[0.7rem] text-emerald-300 h-3"
            >
              {saveMessage}
            </div>
          </div>
        </div>
      </div>

      {/* Recommandations IA (TacticService.analyze_and_recommend) */}
      {analysis && (analysis.recommended_formation || analysis.confidence_score > 0) && (
        <div className="rounded-2xl bg-slate-950/95 border border-sky-500/20 p-4">
          <h2 className="text-sm font-semibold text-slate-200 mb-2 flex items-center gap-2">
            <FontAwesomeIcon icon={faBullseye} className="text-sky-400" />
            AI recommendations
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-slate-400">Best fit:</span>
            <span className="font-semibold text-sky-300">{analysis.recommended_formation || '—'}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">{analysis.recommended_style || '—'}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs">
              {Math.round((analysis.confidence_score ?? 0) * 100)}% confidence
            </span>
            {analysis.recommended_formation && selectedFormation !== analysis.recommended_formation && (
              <button
                type="button"
                className="text-xs px-2 py-1 rounded-full bg-sky-500/20 border border-sky-500/50 text-sky-300 hover:bg-sky-500/30"
                onClick={() => onFormationChange(analysis.recommended_formation)}
              >
                Use {analysis.recommended_formation}
              </button>
            )}
          </div>
          {analysis.alternatives && analysis.alternatives.length > 0 && (
            <p className="mt-2 text-[0.7rem] text-slate-500">
              Alternatives: {analysis.alternatives.slice(0, 3).map((a) => `${a.formation} (${(a.score * 100).toFixed(0)}%)`).join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Rapport tactique (TacticManager) */}
      {report && (report.best_formations.length > 0 || report.worst_formations.length > 0 || report.total_matches_tracked > 0) && (
        <div className="card border border-indigo-500/20 bg-slate-950/90">
          <h2 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
            <FontAwesomeIcon icon={faChartLine} className="text-indigo-400" />
            Tactical report
          </h2>
          <p className="text-[0.75rem] text-slate-400 mb-3">
            Historical performance by formation and style (TacticManager). Based on {report.total_matches_tracked} matches tracked.
          </p>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            {report.best_formations.length > 0 && (
              <div>
                <span className="text-[0.7rem] uppercase tracking-wide text-emerald-400">Best formations</span>
                <ul className="mt-1 space-y-1">
                  {report.best_formations.slice(0, 4).map((f, i) => (
                    <li key={i} className="flex justify-between text-slate-200">
                      <span>{f.name}</span>
                      <span className="text-slate-400">{(f.win_rate * 100).toFixed(0)}% ({f.matches})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {report.worst_formations.length > 0 && (
              <div>
                <span className="text-[0.7rem] uppercase tracking-wide text-rose-400">Avoid</span>
                <ul className="mt-1 space-y-1">
                  {report.worst_formations.slice(0, 4).map((f, i) => (
                    <li key={i} className="flex justify-between text-slate-200">
                      <span>{f.name}</span>
                      <span className="text-slate-400">{(f.win_rate * 100).toFixed(0)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {Object.keys(report.style_effectiveness || {}).length > 0 && (
              <div>
                <span className="text-[0.7rem] uppercase tracking-wide text-sky-400">Style effectiveness</span>
                <ul className="mt-1 space-y-1">
                  {Object.entries(report.style_effectiveness).slice(0, 4).map(([style, data]) => (
                    <li key={style} className="flex justify-between text-slate-200">
                      <span className="capitalize">{style.replace(/_/g, ' ')}</span>
                      <span className="text-slate-400">
                        {typeof data?.win_rate === 'number' ? `${(data.win_rate * 100).toFixed(0)}%` : '-'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card space-y-4">
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <h2>Press & defensive line</h2>
            <div className="flex flex-wrap gap-2 text-[0.7rem]">
              <button
                className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 hover:bg-slate-800"
                onClick={() => applyPreset('deep_block')}
              >
                <FontAwesomeIcon icon={faShield} className="mr-1 text-sky-300" />
                Deep block
              </button>
              <button
                className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 hover:bg-slate-800"
                onClick={() => applyPreset('balanced')}
              >
                Balanced
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2 mb-1">
              <FontAwesomeIcon icon={faFire} className="text-amber-300" />
              Pressing intensity ({pending.pressingIntensity})
            </label>
            <input
              type="range"
              min={0}
              placeholder='pressing intensity'
              max={100}
              value={pending.pressingIntensity ?? 50}
              onChange={(e) => updateField('pressingIntensity', Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1 flex items-center gap-2 text-[0.7rem] text-slate-400">
              <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                  style={{ width: `${pending.pressingIntensity ?? 50}%` }}
                />
              </div>
              <span>{qualitative.pressing}</span>
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2 mb-1">
              <FontAwesomeIcon icon={faArrowsUpDown} className="text-emerald-300" />
              Defensive line height ({pending.defensiveLineHeight})
            </label>
            <input
              type="range"
              min={0}
              max={100}
              placeholder='ligne defencive'
              value={pending.defensiveLineHeight ?? 50}
              onChange={(e) => updateField('defensiveLineHeight', Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1 flex items-center gap-2 text-[0.7rem] text-slate-400">
              <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-400"
                  style={{ width: `${pending.defensiveLineHeight ?? 50}%` }}
                />
              </div>
              <span>{qualitative.line}</span>
            </div>
          </div>
        </div>
        <div className="card space-y-4">
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <h2>Width, tempo & risk</h2>
            <div className="flex flex-wrap gap-2 text-[0.7rem]">
              <button
                className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 hover:bg-slate-800"
                onClick={() => applyPreset('gegenpress')}
              >
                <FontAwesomeIcon icon={faFire} className="mr-1 text-amber-300" />
                High press
              </button>
              <button
                className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 hover:bg-slate-800"
                onClick={() => applyPreset('all_out_attack')}
              >
                <FontAwesomeIcon icon={faFutbol} className="mr-1 text-rose-300" />
                All-out attack
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2 mb-1">
              <FontAwesomeIcon icon={faArrowsLeftRight} className="text-sky-300" />
              Width ({pending.width})
            </label>
            <input
              type="range"
              min={0}
              max={100}
              placeholder='update'
              value={pending.width ?? 50}
              onChange={(e) => updateField('width', Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1 flex items-center gap-2 text-[0.7rem] text-slate-400">
              <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-400"
                  style={{ width: `${pending.width ?? 50}%` }}
                />
              </div>
              <span>{qualitative.width}</span>
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2 mb-1">
              <FontAwesomeIcon icon={faBolt} className="text-yellow-300" />
              Tempo ({pending.tempo})
            </label>
            <input
              type="range"
              min={0}
              max={100}
              placeholder='tempo'
              value={pending.tempo ?? 50}
              onChange={(e) => updateField('tempo', Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1 flex items-center gap-2 text-[0.7rem] text-slate-400">
              <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                  style={{ width: `${pending.tempo ?? 50}%` }}
                />
              </div>
              <span>{qualitative.tempo}</span>
            </div>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-400 flex items-center gap-2 mb-1">
              <FontAwesomeIcon icon={faBullseye} className="text-rose-300" />
              Passing risk ({pending.passingRisk})
            </label>
            <input
              type="range"
              min={0}
              placeholder='risk'
              max={100}
              value={pending.passingRisk ?? 50}
              onChange={(e) => updateField('passingRisk', Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1 flex items-center gap-2 text-[0.7rem] text-slate-400">
              <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-slate-400 via-sky-400 to-rose-400"
                  style={{ width: `${pending.passingRisk ?? 50}%` }}
                />
              </div>
              <span>{qualitative.risk}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 flex items-center gap-2 text-sm">
          <span>Tactical shape preview</span>
        </h2>
        <p className="text-[0.75rem] text-slate-400 mb-3">
          A simple visualisation of your defensive line height and team width on the pitch.
        </p>
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <svg
            width="260"
            height="140"
            viewBox="0 0 260 140"
            className="rounded-xl border border-slate-700 bg-gradient-to-b from-slate-900 to-slate-950"
          >
            <rect x="10" y="10" width="240" height="120" rx="10" ry="10" fill="transparent" stroke="#475569" />
            {/* halfway line */}
            <line x1="10" y1="70" x2="250" y2="70" stroke="#1e293b" strokeDasharray="4 4" />
            {/* defensive line */}
            <line
              x1={130 - pitchPreview.lineWidth / 2}
              y1={pitchPreview.lineY}
              x2={130 + pitchPreview.lineWidth / 2}
              y2={pitchPreview.lineY}
              stroke="#38bdf8"
              strokeWidth={3}
            />
            {/* small player markers */}
            {Array.from({ length: 4 }).map((_, i) => {
              const spacing = pitchPreview.lineWidth / 3;
              const cx = 130 - pitchPreview.lineWidth / 2 + spacing * i;
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={pitchPreview.lineY}
                  r={4}
                  fill="#22c55e"
                  stroke="#0f172a"
                  strokeWidth={1}
                />
              );
            })}
          </svg>
          <div className="text-[0.8rem] text-slate-300 space-y-1">
            <div>
              <span className="text-slate-400">Defensive line:</span>{' '}
              <span className="font-semibold">{qualitative.line}</span>
            </div>
            <div>
              <span className="text-slate-400">Width:</span>{' '}
              <span className="font-semibold">{qualitative.width}</span>
            </div>
            <div>
              <span className="text-slate-400">Pressing & tempo combo:</span>{' '}
              <span className="font-semibold">
                {intensityScore < 0.33
                  ? 'Low intensity – conserve energy'
                  : intensityScore < 0.66
                  ? 'Balanced intensity'
                  : 'High intensity – demanding on players'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Équipe type : titulaires + terrain */}
      <div className="card border border-emerald-500/20 bg-slate-950/90">
        <h2 className="text-sm font-semibold text-slate-200 mb-2 flex items-center gap-2">
          <FontAwesomeIcon icon={faUsers} className="text-emerald-400" />
          Team sheet
        </h2>
        <p className="text-[0.75rem] text-slate-400 mb-3">
          Starting XI and substitutes by position. Formation determines slot layout on the pitch.
        </p>
        <div className="flex flex-wrap gap-2 items-center mb-4">
          <span className="text-[0.7rem] uppercase tracking-wide text-slate-500">Formation</span>
          <select
            value={selectedFormation}
            onChange={(e) => onFormationChange(e.target.value)}
            className="text-sm rounded-lg bg-slate-800 border border-slate-600 text-slate-200 px-3 py-1.5"
          >
            {FORMATION_OPTIONS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 min-w-0" key={`pitch-${selectedFormation}-${formationSlots?.formation ?? ''}`}>
            <div className="rounded-xl border border-slate-700 bg-[#0f172a] overflow-hidden aspect-[3/2] max-w-lg mx-auto">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="w-full h-full"
              >
                <defs>
                  <linearGradient id="pitchGrad" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#134e4a" />
                    <stop offset="100%" stopColor="#14532d" />
                  </linearGradient>
                </defs>
                <rect width="100" height="100" fill="url(#pitchGrad)" opacity="0.4" />
                <rect x="2" y="2" width="96" height="96" fill="none" stroke="#475569" strokeWidth="0.8" />
                <line x1="2" y1="50" x2="98" y2="50" stroke="#475569" strokeWidth="0.6" strokeDasharray="2 2" />
                <circle cx="50" cy="50" r="8" fill="none" stroke="#475569" strokeWidth="0.5" />
                <rect x="40" y="2" width="20" height="12" fill="none" stroke="#475569" strokeWidth="0.5" />
                <rect x="40" y="86" width="20" height="12" fill="none" stroke="#475569" strokeWidth="0.5" />
                {(formationSlots?.slots ?? []).map((slot, idx) => {
                  const sx = slot.x;
                  const sy = 100 - slot.y;
                  const assignment = starters.find((s) => s.slotIndex === idx);
                  const num = assignment?.player.jersey_number ?? null;
                  const lastName = assignment?.player.name?.split(' ').pop() ?? '';
                  const displayName = lastName.slice(0, 6);
                  return (
                    <g key={idx}>
                      <circle
                        cx={sx}
                        cy={sy}
                        r={assignment ? 5.5 : 4}
                        fill={assignment ? '#22c55e' : '#334155'}
                        stroke="#0f172a"
                        strokeWidth={1}
                      />
                      <text
                        x={sx}
                        y={sy - 1.2}
                        textAnchor="middle"
                        fontSize={2.8}
                        fill="#fbbf24"
                        fontWeight="700"
                      >
                        {assignment ? (num ?? '—') : slot.position}
                      </text>
                      <text
                        x={sx}
                        y={sy + 1.8}
                        textAnchor="middle"
                        fontSize={1.8}
                        fill="#e2e8f0"
                        fontWeight="500"
                      >
                        {assignment ? displayName : ''}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-[0.65rem] text-slate-500 mt-1 text-center">
              {formationSlots ? (
                <>Our goal (bottom) → Opposition goal (top). Numéro + nom par joueur. Formation {formationSlots.formation}.</>
              ) : (
                <>Chargement de la disposition {selectedFormation}…</>
              )}
            </p>
          </div>
          <div className="lg:w-72 space-y-3">
            <div>
              <span className="text-[0.7rem] uppercase tracking-wide text-emerald-400">Starters (click number to edit)</span>
              <ul className="mt-1 space-y-1 text-sm">
                {starters.map(({ slotIndex, player }) => {
                  const slot = formationSlots?.slots[slotIndex];
                  const isEditing = editingJerseyPlayerId === player.id;
                  const num = player.jersey_number ?? '—';
                  return (
                    <li key={player.id} className="flex justify-between items-center text-slate-200 gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        {isEditing ? (
                          <>
                            <input
                              type="number"
                              min={1}
                              max={99}
                              value={editingJerseyValue}
                              onChange={(e) => setEditingJerseyValue(e.target.value)}
                              className="w-10 rounded bg-slate-800 border border-slate-600 px-1 py-0.5 text-xs text-slate-200"
                            />
                            <button
                              type="button"
                              className="text-[0.65rem] text-emerald-400 hover:underline"
                              onClick={async () => {
                                const n = Math.max(1, Math.min(99, parseInt(editingJerseyValue, 10) || 1));
                                try {
                                  await api.patch(`/players/${player.id}/jersey-number`, { number: n });
                                  setSquad((prev) => prev.map((p) => p.id === player.id ? { ...p, jersey_number: n } : p));
                                } catch {
                                  // ignore
                                }
                                setEditingJerseyPlayerId(null);
                                setEditingJerseyValue('');
                              }}
                            >
                              Ok
                            </button>
                            <button type="button" className="text-[0.65rem] text-slate-500" onClick={() => { setEditingJerseyPlayerId(null); setEditingJerseyValue(''); }}>Annuler</button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="w-6 h-6 rounded bg-slate-700 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 hover:bg-slate-600"
                            title="Changer le numéro"
                            onClick={() => {
                              setEditingJerseyPlayerId(player.id);
                              setEditingJerseyValue(String(player.jersey_number ?? ''));
                            }}
                          >
                            {num}
                          </button>
                        )}
                        <span className="truncate">{player.name}</span>
                      </span>
                      <span className="text-slate-400 shrink-0 text-xs">{slot?.position ?? '-'} · {player.overall ?? '-'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <span className="text-[0.7rem] uppercase tracking-wide text-slate-500 flex items-center gap-1">
                <FontAwesomeIcon icon={faFutbolBall} className="text-slate-500" />
                Substitutes
              </span>
              <ul className="mt-1 space-y-1 text-sm">
                {substitutes.slice(0, 7).map((p) => {
                  const isEditing = editingJerseyPlayerId === p.id;
                  const num = p.jersey_number ?? '—';
                  return (
                    <li key={p.id} className="flex justify-between items-center text-slate-400 gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        {isEditing ? (
                          <>
                            <input
                              type="number"
                              min={1}
                              max={99}
                              value={editingJerseyValue}
                              onChange={(e) => setEditingJerseyValue(e.target.value)}
                              className="w-10 rounded bg-slate-800 border border-slate-600 px-1 py-0.5 text-xs"
                            />
                            <button type="button" className="text-[0.65rem] text-emerald-400" onClick={async () => {
                              const n = Math.max(1, Math.min(99, parseInt(editingJerseyValue, 10) || 1));
                              try {
                                await api.patch(`/players/${p.id}/jersey-number`, { number: n });
                                setSquad((prev) => prev.map((x) => x.id === p.id ? { ...x, jersey_number: n } : x));
                              } catch { /* ignore */ }
                              setEditingJerseyPlayerId(null);
                              setEditingJerseyValue('');
                            }}>Ok</button>
                            <button type="button" className="text-[0.65rem]" onClick={() => { setEditingJerseyPlayerId(null); setEditingJerseyValue(''); }}>Annuler</button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="w-6 h-6 rounded bg-slate-700/80 text-amber-300/90 font-bold text-xs flex items-center justify-center shrink-0 hover:bg-slate-600"
                            onClick={() => { setEditingJerseyPlayerId(p.id); setEditingJerseyValue(String(p.jersey_number ?? '')); }}
                          >
                            {num}
                          </button>
                        )}
                        <span className="truncate">{p.name}</span>
                      </span>
                      <span className="shrink-0 text-xs">{p.position ?? '-'} · {p.overall ?? '-'}</span>
                    </li>
                  );
                })}
                {substitutes.length > 7 && (
                  <li className="text-[0.7rem] text-slate-500">+{substitutes.length - 7} more</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

