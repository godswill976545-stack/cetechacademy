'use client';

import React, { useEffect, useState } from 'react';

interface WatermarkOverlayProps {
  studentName: string;
  studentCode: string;
}

/**
 * F9.2 — Per-user dynamic watermark overlay.
 * Renders a repeating grid of semi-transparent text showing
 * the student's name, ID, and current timestamp.
 */
export default function WatermarkOverlay({ studentName, studentCode }: WatermarkOverlayProps) {
  const [timestamp, setTimestamp] = useState(() => formatTime());

  useEffect(() => {
    const interval = setInterval(() => {
      setTimestamp(formatTime());
    }, 60_000); // update every minute
    return () => clearInterval(interval);
  }, []);

  const text = `${studentName} · ${studentCode} · ${timestamp}`;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden select-none"
      aria-hidden="true"
    >
      <div className="absolute inset-0 -rotate-30 scale-150">
        {Array.from({ length: 80 }).map((_, i) => (
          <div
            key={i}
            className="whitespace-nowrap text-[10px] font-bold tracking-wider"
            style={{
              color: 'oklch(0.5 0.02 260 / 0.06)',
              marginTop: i % 2 === 0 ? '0' : '1.5rem',
              lineHeight: '2.2rem',
            }}
          >
            {text}
          </div>
        ))}
      </div>
    </div>
  );
}

function formatTime(): string {
  return new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
