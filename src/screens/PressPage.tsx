import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  CareerSummary,
  PressConferencePayload,
  MatchStoryline,
  PlayerIssue,
  SquadEmotionStateResponse,
  JobOffersResponse,
  JobOfferPayload
} from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMicrophoneLines, faNewspaper, faGaugeHigh } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const PressPage = () => {
  const [lastPre, setLastPre] = useState<PressConferencePayload | null>(null);
  const [lastPost, setLastPost] = useState<PressConferencePayload | null>(null);
  const [storyline, setStoryline] = useState<MatchStoryline | null>(null);
  const [squadEmotions, setSquadEmotions] = useState<SquadEmotionStateResponse | null>(null);
  const [issues, setIssues] = useState<PlayerIssue[]>([]);
  const [offers, setOffers] = useState<JobOfferPayload[]>([]);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const res = await api.get<JobOffersResponse>('/career/job-offers');
      setOffers(res.data.offers);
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
    if (headerRef.current) {
      gsap.from(headerRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out'
      });
    }
    if (bodyRef.current) {
      gsap.from(bodyRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [lastPre, lastPost, offers.length]);

  useEffect(() => {
    if (!lastPost?.matchId) {
      setStoryline(null);
      return;
    }
    api
      .get<MatchStoryline>(`/matches/${lastPost.matchId}/storyline`)
      .then((res) => setStoryline(res.data))
      .catch(console.error);
  }, [lastPost]);

  const triggerPreMatch = async () => {
    const res = await api.post<PressConferencePayload>('/press/pre-match/example_match_id');
    setLastPre(res.data);
  };

  const triggerPostMatch = async () => {
    const res = await api.post<PressConferencePayload>('/press/post-match/example_match_id');
    setLastPost(res.data);
  };

  const acceptOffer = async (clubId: string) => {
    await api.post(`/career/job-offers/${clubId}/accept`);
    const res = await api.get<JobOffersResponse>('/career/job-offers');
    setOffers(res.data.offers);
  };

  const totalPressExchanges =
    (lastPre?.exchanges.length || 0) + (lastPost?.exchanges.length || 0);
  const interviewIntensity = Math.max(0, Math.min(1, totalPressExchanges / 10));

  const mediaMoodLabel =
    interviewIntensity < 0.33
      ? 'Calm media environment'
      : interviewIntensity < 0.66
      ? 'Normal pressure'
      : 'High media pressure';

  const hasOffers = offers.length > 0;

  const offerAttractiveness = useMemo(
    () =>
      offers.map((o) => ({
        ...o,
        score: o.salary * o.contractYears
      })),
    [offers]
  );

  const bestOffer =
    offerAttractiveness.length > 0
      ? [...offerAttractiveness].sort((a, b) => b.score - a.score)[0]
      : null;

  const issueMap = useMemo(() => {
    const map = new Map<string, PlayerIssue>();
    for (const issue of issues) {
      map.set(issue.playerId, issue);
    }
    return map;
  }, [issues]);

  const veryUnhappyPlayers = useMemo(() => {
    const players = squadEmotions?.players ?? [];
    return players.filter((p) => p.emotionTag === 'very_unhappy');
  }, [squadEmotions]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock press data.</div>
      </div>
    );
  }

  return (
    <div className="page space-y-4">
      <div
        ref={headerRef}
        className="rounded-2xl bg-slate-950/95 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
            Media & career
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faMicrophoneLines} className="text-sky-400" />
            Media & Career
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {totalPressExchanges} recent press exchanges · {offers.length} job offers
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-200">
          <div className="inline-flex items-center gap-2">
            <FontAwesomeIcon icon={faGaugeHigh} className="text-amber-300" />
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wide text-slate-400">
                Media pressure
              </span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-500"
                    style={{ width: `${Math.round(interviewIntensity * 100)}%` }}
                  />
                </div>
                <span className="text-[0.65rem] text-slate-400">
                  {mediaMoodLabel}
                </span>
              </div>
            </div>
          </div>
          {bestOffer && (
            <div className="inline-flex flex-col gap-1 text-xs text-slate-300">
              <span className="uppercase tracking-wide text-slate-400">
                Best offer
              </span>
              <span className="text-sm font-semibold">
                {bestOffer.clubName} ({bestOffer.leagueName})
              </span>
              <span className="text-[0.7rem] text-slate-400">
                €{bestOffer.salary.toLocaleString()}/week · {bestOffer.contractYears} years
              </span>
            </div>
          )}
        </div>
      </div>

      <div ref={bodyRef} className="space-y-3">
        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faMicrophoneLines} className="text-sky-400" />
            Press conferences
          </h2>
          <p className="text-[0.75rem] text-slate-400 mt-1">
            Trigger demo conferences to get a feel for pre- and post-match media dynamics.
          </p>
          <div className="flex flex-wrap gap-2 mb-3 mt-2">
            <button
              onClick={triggerPreMatch}
              className="text-xs px-3 py-1 rounded-full bg-slate-800 hover:bg-slate-700"
            >
              Pre-match conference (demo)
            </button>
            <button
              onClick={triggerPostMatch}
              className="text-xs px-3 py-1 rounded-full bg-slate-800 hover:bg-slate-700"
            >
              Post-match conference (demo)
            </button>
          </div>
          {lastPre && (
            <div className="mb-3">
              <h3 className="text-sm font-semibold mb-1">Last pre-match conference</h3>
              <ul className="space-y-1 text-sm">
                {lastPre.exchanges.map((e, i) => (
                  <li key={i}>
                    <strong>[{e.category}]</strong> {e.question} – <em>{e.answer}</em>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {lastPost && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Last post-match conference</h3>
              <ul className="space-y-1 text-sm">
                {lastPost.exchanges.map((e, i) => (
                  <li key={i}>
                    <strong>[{e.category}]</strong> {e.question} – <em>{e.answer}</em>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {veryUnhappyPlayers.length > 0 && (
            <div className="mt-3 text-[0.75rem] text-amber-300">
              Squad mood: {veryUnhappyPlayers[0].name} –{' '}
              {issueMap.get(veryUnhappyPlayers[0].playerId)?.message ||
                'Frustrated by lack of game time.'}
            </div>
          )}
          {!lastPre && !lastPost && (
            <p className="text-sm text-slate-400 mt-2">No conference triggered yet.</p>
          )}
        </div>

        {storyline && (
          <div className="card">
            <h2 className="flex items-center gap-2">
              <FontAwesomeIcon icon={faNewspaper} className="text-emerald-400" />
              Headlines
            </h2>
            <p className="text-sm text-slate-200 mt-1">{storyline.headline}</p>
            <div className="mt-2 text-xs text-slate-400">Key storylines</div>
            <ul className="mt-1 list-disc pl-5 text-sm text-slate-300 space-y-1">
              {storyline.keyPoints.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-2 text-[0.65rem] text-slate-400">
              {storyline.tags.map((tag) => (
                <span key={tag} className="px-2 py-0.5 rounded-full bg-slate-800">
                  {tag.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="flex items-center gap-2">
            <FontAwesomeIcon icon={faNewspaper} className="text-emerald-400" />
            Job offers
          </h2>
          {hasOffers ? (
            <ul className="space-y-2 text-sm mt-2">
              {offers.map((o) => (
                <li
                  key={o.offerId}
                  className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-900/80 px-3 py-1.5"
                >
                  <div>
                    <div className="font-semibold text-slate-100">
                      {o.clubName}
                    </div>
                    <div className="text-[0.7rem] text-slate-400">
                      {o.leagueName} · €{o.salary.toLocaleString()}/week · {o.contractYears} years · objective{' '}
                      {o.objective}
                    </div>
                  </div>
                  <button
                    className="text-xs px-3 py-1 rounded-full bg-emerald-500/90 text-slate-950 hover:bg-emerald-400"
                    onClick={() => acceptOffer(o.clubId)}
                  >
                    Accept
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 mt-1">No pending offers.</p>
          )}
        </div>
      </div>
    </div>
  );
};

