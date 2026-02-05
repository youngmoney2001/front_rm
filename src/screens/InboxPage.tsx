import { useEffect, useRef, useState } from 'react';
import { api, CareerSummary, InboxItem } from '../api/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faInbox } from '@fortawesome/free-solid-svg-icons';
import { gsap } from 'gsap';

export const InboxPage = () => {
  const [items, setItems] = useState<InboxItem[]>([]);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [hasCareer, setHasCareer] = useState<boolean | null>(null);

  useEffect(() => {
    const load = async () => {
      const careerRes = await api.get<CareerSummary>('/career');
      const activeClub = careerRes.data.currentClubId;
      setHasCareer(Boolean(activeClub));
      if (!activeClub) return;
      const res = await api.get<InboxItem[]>('/inbox');
      setItems(res.data);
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
    if (listRef.current) {
      gsap.from(listRef.current, {
        opacity: 0,
        y: 10,
        duration: 0.35,
        ease: 'power2.out',
        delay: 0.08
      });
    }
  }, [items.length]);

  if (hasCareer === false) {
    return (
      <div className="page">
        <div className="card">Start a career to unlock inbox data.</div>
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
            Board & fans
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <FontAwesomeIcon icon={faInbox} className="text-sky-300" />
            Inbox
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {items.length} messages from the board and supporters
          </p>
        </div>
      </div>

      <div ref={listRef} className="card">
        <h2 className="text-sm font-semibold text-slate-200 mb-2">Latest messages</h2>
        {items.length === 0 ? (
          <p className="text-sm text-slate-400">No inbox messages yet.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-700/60 bg-slate-900/70 px-3 py-2"
              >
                <div className="text-[0.7rem] uppercase tracking-wide text-slate-400">
                  {item.type}
                </div>
                <div className="font-semibold text-slate-100">{item.title}</div>
                <div className="text-[0.8rem] text-slate-300">{item.body}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
