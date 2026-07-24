'use client';

import React from 'react';

interface ContentProtectionProps {
  children: React.ReactNode;
}

/**
 * F9.1 — Disables text selection, copy, right-click, and drag on lesson content.
 * This is a deterrent, not true security (see PRD §9).
 */
export default function ContentProtection({ children }: ContentProtectionProps) {
  return (
    <div
      className="select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{ userSelect: 'none' as const }}
    >
      {children}
    </div>
  );
}
