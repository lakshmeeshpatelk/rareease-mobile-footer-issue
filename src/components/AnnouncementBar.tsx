'use client';

import { useState, useEffect } from 'react';

const DEFAULT_MSGS = [
  '✦ Free shipping pan India on all orders ✦',
  '✦ SS25 Drop is live — limited stock ✦',
  '✦ New drops every Friday · @rareeaseofficial ✦',
];

export const ANN_STORAGE_KEY   = 'rareease-ann-messages';
export const ANN_DISMISSED_KEY = 'rareease-ann-dismissed';

/** Read active messages from localStorage (set by admin) or fall back to defaults. */
function loadMessages(): string[] {
  try {
    const raw = localStorage.getItem(ANN_STORAGE_KEY);
    if (!raw) return DEFAULT_MSGS;
    const parsed: { text: string; active: boolean }[] = JSON.parse(raw);
    const active = parsed.filter(m => m.active).map(m => m.text);
    return active.length > 0 ? active : DEFAULT_MSGS;
  } catch {
    return DEFAULT_MSGS;
  }
}

export default function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(true); // start hidden to avoid flash
  const [idx,  setIdx]   = useState(0);
  const [msgs, setMsgs]  = useState<string[]>(DEFAULT_MSGS);

  useEffect(() => {
    const wasDismissed = sessionStorage.getItem(ANN_DISMISSED_KEY);
    if (!wasDismissed) setDismissed(false);
    setMsgs(loadMessages());

    // Re-read if admin updates messages in another tab
    const onStorage = (e: StorageEvent) => {
      if (e.key === ANN_STORAGE_KEY) setMsgs(loadMessages());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % msgs.length), 3500);
    return () => clearInterval(t);
  }, [msgs.length]);

  const handleDismiss = () => {
    sessionStorage.setItem(ANN_DISMISSED_KEY, '1');
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <div className="ann-bar">
      <p className="ann-text">{msgs[idx]}</p>
      <button className="ann-close" onClick={handleDismiss} aria-label="Dismiss">✕</button>
    </div>
  );
}
