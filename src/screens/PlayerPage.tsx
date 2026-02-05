import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, PlayerCardResponse } from '../api/client';
import { AttributeRadar } from '../ui/AttributeRadar';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFlag,
  faHeartPulse,
  faPersonRunning,
  faShoePrints,
  faHandshake,
  faCalendar,
  faEuroSign,
  faChevronLeft,
  faStar,
  faChartLine,
  faShield,
  faBrain,
  faDumbbell,
  faFutbol
} from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const PlayerPage = () => {
  const { playerId } = useParams();
  const navigate = useNavigate();
  const [player, setPlayer] = useState<PlayerCardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const statsRef = useRef<HTMLDivElement | null>(null);
  const attributesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!playerId) return;
    const load = async () => {
      try {
        const res = await api.get<PlayerCardResponse>(`/players/${playerId}/card`);
        setPlayer(res.data);
      } finally {
        setLoading(false);
      }
    };
    load().catch(console.error);
  }, [playerId]);

  useEffect(() => {
    if (cardRef.current) {
      gsap.from(cardRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power3.out'
      });
    }
  }, [player]);

  const transferDesire = useMemo(() => {
    if (!player) return 0.2;
    let score = 0.2;
    if (player.emotionTag === 'very_unhappy') score += 0.4;
    else if (player.emotionTag === 'unhappy') score += 0.25;
    else if (player.emotionTag === 'neutral') score += 0.1;
    else if (player.emotionTag === 'happy') score -= 0.05;
    else if (player.emotionTag === 'ecstatic') score -= 0.1;
    if (player.roleTag === 'rotation' || player.roleTag === 'backup') score += 0.15;
    if (player.roleTag === 'hot_prospect' && player.age > 22) score += 0.1;
    const daysRemaining = player.contract?.daysRemaining ?? null;
    if (daysRemaining !== null) {
      if (daysRemaining < 180) score += 0.15;
      else if (daysRemaining > 730) score -= 0.1;
    }
    return Math.max(0, Math.min(1, score));
  }, [player]);

  const getEmotionColor = (emotion: string) => {
    switch (emotion) {
      case 'ecstatic': return 'text-green-400';
      case 'happy': return 'text-emerald-400';
      case 'neutral': return 'text-yellow-400';
      case 'unhappy': return 'text-orange-400';
      case 'very_unhappy': return 'text-red-400';
      default: return 'text-slate-400';
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'star': return 'text-purple-400';
      case 'key_player': return 'text-blue-400';
      case 'rotation': return 'text-cyan-400';
      case 'backup': return 'text-slate-400';
      case 'hot_prospect': return 'text-emerald-400';
      default: return 'text-slate-400';
    }
  };

  const careerStatsEntries = useMemo(() => {
    if (!player?.careerStats) return [];
    const entries = Object.entries(player.careerStats);
    if (entries.length === 0) return [];
    const maxValue = Math.max(...entries.map(([, v]) => Number(v)));
    return entries.map(([key, value]) => ({
      key,
      label: key.replace(/_/g, ' '),
      value: Number(value),
      ratio: maxValue > 0 ? Number(value) / maxValue : 0
    }));
  }, [player?.careerStats]);

  useEffect(() => {
    if (statsRef.current) {
      gsap.from(statsRef.current.children, {
        opacity: 0,
        y: 10,
        stagger: 0.05,
        duration: 0.4,
        ease: 'power2.out',
        delay: 0.2
      });
    }
  }, [player]);

  useEffect(() => {
    if (attributesRef.current) {
      gsap.from(attributesRef.current.children, {
        opacity: 0,
        x: -20,
        stagger: 0.03,
        duration: 0.4,
        ease: 'power2.out'
      });
    }
  }, [player]);

  const attrs = (player && player.attributes) ? player.attributes : {};

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-500"></div>
          <p className="mt-4 text-slate-400">Loading player data...</p>
        </div>
      </div>
    );
  }

  if (!player) {
    return (
      <div className="text-center py-12">
        <div className="text-5xl mb-4 text-slate-700">⚽</div>
        <h2 className="text-xl font-semibold text-slate-300 mb-2">Player not found</h2>
        <p className="text-slate-500 mb-6">The requested player could not be loaded.</p>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <FontAwesomeIcon icon={faChevronLeft} />
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-300 transition-colors mb-6"
        >
          <FontAwesomeIcon icon={faChevronLeft} />
          Back
        </button>
      </div>

      {/* Player Card */}
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 mb-8 shadow-2xl"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 via-emerald-500/5 to-blue-500/5" />
        <div className="relative p-6 md:p-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Basic Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`text-sm font-semibold px-3 py-1 rounded-full  border-opacity-30`}>
                      {player.roleTag?.replace('_', ' ') || 'Unknown'}
                    </div>
                    <div className={`text-sm font-semibold px-3 py-1 rounded-full  border-opacity-30`}>
                      {player.emotionTag || 'neutral'}
                    </div>
                  </div>
                  <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                    {player.name}
                    <span className="ml-3 text-2xl text-emerald-400">{player.overall}</span>
                  </h1>
                  <div className="flex flex-wrap gap-4 text-slate-300 mb-6">
                    <div className="flex items-center gap-2">
                      <FontAwesomeIcon icon={faFlag} className="text-sky-400" />
                      <span>{player.nationality}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FontAwesomeIcon icon={faStar} className="text-yellow-400" />
                      <span>{player.age} years</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FontAwesomeIcon icon={faFutbol} className="text-emerald-400" />
                      <span>{player.position}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FontAwesomeIcon icon={faShoePrints} className="text-amber-400" />
                      <span>{player.preferredFoot}</span>
                    </div>
                  </div>
                </div>
                
                {/* Overall Rating Circle */}
                <div className="relative">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 p-1">
                    <div className="w-full h-full rounded-full bg-slate-900 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold text-white">{player.overall}</span>
                      <span className="text-xs text-slate-400">OVERALL</span>
                    </div>
                  </div>
                  <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                    <span className="text-sm text-cyan-300">Pot: {player.potential}</span>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div ref={statsRef} className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                  <div className="flex items-center gap-2 mb-2">
                    <FontAwesomeIcon icon={faHeartPulse} className="text-rose-400" />
                    <span className="text-sm text-slate-400">Morale</span>
                  </div>
                  <div className="text-xl font-semibold text-white">{player.morale}</div>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                  <div className="flex items-center gap-2 mb-2">
                    <FontAwesomeIcon icon={faPersonRunning} className="text-lime-400" />
                    <span className="text-sm text-slate-400">Fatigue</span>
                  </div>
                  <div className="text-xl font-semibold text-white">{player.fatigue}</div>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                  <div className="flex items-center gap-2 mb-2">
                    <FontAwesomeIcon icon={faChartLine} className="text-blue-400" />
                    <span className="text-sm text-slate-400">Form</span>
                  </div>
                  <div className="text-xl font-semibold text-white">{player.form}</div>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                  <div className="flex items-center gap-2 mb-2">
                    <FontAwesomeIcon icon={faShield} className="text-purple-400" />
                    <span className="text-sm text-slate-400">Experience</span>
                  </div>
                  <span className="text-xl font-semibold text-white">{player.experienceLevel}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transfer Bar */}
          <div className="mt-8 pt-6 border-t border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <FontAwesomeIcon icon={faHandshake} className="text-emerald-400" />
                <span className="text-sm font-medium text-slate-300">Transfer Desire</span>
              </div>
              <span className="text-sm font-semibold text-slate-300">
                {Math.round(transferDesire * 100)}%
              </span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.round(transferDesire * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Attribute Radar */}
          <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                <FontAwesomeIcon icon={faChartLine} className="text-cyan-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">Attribute Radar</h2>
            </div>
            <AttributeRadar player={player} />
          </div>

          {/* Detailed Attributes */}
          <div ref={attributesRef} className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800">
            <h2 className="text-xl font-semibold text-white mb-6">Attributes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(attrs).map(([category, values]) => (
                <div key={category} className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/50">
                  <h3 className="text-lg font-semibold text-slate-200 mb-3 capitalize">
                    {category.replace('_', ' ')}
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(values).map(([name, value]) => (
                      <div key={name} className="flex items-center justify-between group hover:bg-slate-800/50 p-2 rounded-lg transition-colors">
                        <span className="text-sm text-slate-400 capitalize">
                          {name.replace(/_/g, ' ')}
                        </span>
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full"
                              style={{ width: `${(value / 20) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-semibold text-white min-w-[2rem] text-right">
                            {value}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Contract Info */}
          <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <FontAwesomeIcon icon={faEuroSign} className="text-emerald-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">Contract Details</h2>
            </div>
            {player.contract != null && player.contract !== undefined ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Weekly Salary</span>
                  <span className="text-lg font-semibold text-white">€{player.contract.weeklySalary ?? 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Contract End</span>
                  <span className="text-white">{player.contract.contractEnd ?? 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Type</span>
                  <span className="text-white">{player.contract.contractType ?? '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Release Clause</span>
                  <span className="text-white">{player.contract.releaseClause != null ? `€${Number(player.contract.releaseClause).toLocaleString()}` : 'None'}</span>
                </div>
                <div className="pt-4 border-t border-slate-800">
                  <div className="flex items-center gap-2 text-slate-400 mb-1">
                    <FontAwesomeIcon icon={faCalendar} />
                    <span>Days Remaining</span>
                  </div>
                  <div className="text-2xl font-bold text-cyan-400">
                    {player.contract.daysRemaining ?? 'N/A'}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-slate-400">No active contract</p>
            )}
          </div>

          {/* Traits */}
          <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800">
            <h2 className="text-xl font-semibold text-white mb-6">Player Traits</h2>
            {!(player.traits?.length) ? (
              <p className="text-slate-400">No known traits</p>
            ) : (
              <div className="space-y-3">
                {(player.traits ?? []).map((trait) => (
                  <div key={trait.id ?? trait.name} className="bg-slate-800/30 rounded-lg p-4 border border-slate-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-white">{trait.name ?? trait.id}</span>
                      <span className="text-xs px-2 py-1 rounded-full bg-sky-500/20 text-sky-300">
                        {trait.category ?? '—'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300">{trait.description ?? ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Career Stats */}
          <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800">
            <h2 className="text-xl font-semibold text-white mb-6">Career Snapshot</h2>
            {careerStatsEntries.length === 0 ? (
              <p className="text-slate-400">No career data available</p>
            ) : (
              <div className="space-y-3">
                {careerStatsEntries.map((stat) => (
                  <div key={stat.key} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-300 capitalize">{stat.label}</span>
                      <span className="font-semibold text-white">{stat.value}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(5, stat.ratio * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={() => navigate(`/transfers?playerId=${player.playerId}&sellingClubId=${player.clubId || ''}`)}
          className="inline-flex items-center gap-3 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white font-semibold transition-all duration-300 hover:scale-105 active:scale-95"
        >
          <FontAwesomeIcon icon={faHandshake} />
          Propose Transfer
        </button>
      </div>
    </div>
  );
};