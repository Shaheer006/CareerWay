import { useEffect, useState } from 'react';

function formatRemaining(expiresAt) {
  if (!expiresAt) return '48:00:00';
  const iso = expiresAt.includes('T') ? expiresAt : `${expiresAt.replace(' ', 'T')}Z`;
  const diffMs = Math.max(0, new Date(iso).getTime() - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export default function CountdownTimer({ expiresAt, suffix = '', large = false }) {
  const [display, setDisplay] = useState(() => formatRemaining(expiresAt));

  useEffect(() => {
    setDisplay(formatRemaining(expiresAt));
    const timer = setInterval(() => {
      setDisplay(formatRemaining(expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <span
      className="mono text-amber"
      style={{
        fontSize: large ? 32 : 13,
        fontWeight: large ? 700 : 600,
        letterSpacing: large ? '0.04em' : 'normal',
      }}
    >
      {display}{suffix ? ` ${suffix}` : ''}
    </span>
  );
}
