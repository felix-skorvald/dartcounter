'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { SetupWizard } from './SetupWizard';
import { GameScreen } from './GameScreen';
import { WinScreen } from './WinScreen';

export function Game() {
  const phase = useGameStore((s) => s.phase);
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch: persisted state only exists after mount.
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <div className="min-h-screen bg-gray-900" />;
  }

  if (phase === 'won') return <WinScreen />;
  if (phase === 'playing') return <GameScreen />;
  return <SetupWizard />;
}
