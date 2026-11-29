'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const MUTE_MS = 5 * 60 * 1000;
const RING_EVERY_MS = 4000;

interface PendingOrder {
  id: string;
  customer_name: string;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener: (type: 'release', cb: () => void) => void;
}

type AudioCtor = typeof AudioContext;

/**
 * New-order alerts for the branch panel: looping chime while 'new' orders are
 * waiting, vibration, screen wake lock, tab title "(N) Pedidos" and a 5-minute mute.
 * Audio can only start after a user gesture, hence start() ("Iniciar turno").
 */
export function useOrderAlerts({
  enabled,
  pendingOrders,
}: {
  enabled: boolean;
  pendingOrders: PendingOrder[];
}) {
  const pendingCount = pendingOrders.length;
  const [started, setStarted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const ctxRef = useRef<AudioContext | null>(null);
  const lockRef = useRef<WakeLockSentinelLike | null>(null);
  const muteTimerRef = useRef<number | null>(null);
  const knownRef = useRef<Set<string> | null>(null);

  const chime = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    [1046, 1318, 1568].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }, []);

  const requestWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!nav.wakeLock || lockRef.current || document.visibilityState !== 'visible') return;
      const lock = await nav.wakeLock.request('screen');
      lockRef.current = lock;
      lock.addEventListener('release', () => {
        lockRef.current = null;
      });
    } catch {
      /* wake lock denied or unsupported: ignore */
    }
  }, []);

  const start = useCallback(async () => {
    const Ctor: AudioCtor | undefined =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (Ctor) {
      const ctx = ctxRef.current ?? new Ctor();
      ctxRef.current = ctx;
      try {
        await ctx.resume();
      } catch {
        /* ignore */
      }
      chime();
    }
    setStarted(true);
    setDismissed(true);
    void requestWakeLock();
  }, [chime, requestWakeLock]);

  const dismiss = useCallback(() => setDismissed(true), []);

  const mute = useCallback(() => {
    setMuted(true);
    if (muteTimerRef.current) window.clearTimeout(muteTimerRef.current);
    muteTimerRef.current = window.setTimeout(() => setMuted(false), MUTE_MS);
  }, []);

  const unmute = useCallback(() => {
    setMuted(false);
    if (muteTimerRef.current) window.clearTimeout(muteTimerRef.current);
  }, []);

  // Announce genuinely new arrivals (and un-mute so they are not missed).
  useEffect(() => {
    if (!enabled) return;
    const ids = new Set(pendingOrders.map((o) => o.id));
    if (knownRef.current === null) {
      knownRef.current = ids;
      return;
    }
    const fresh = pendingOrders.filter((o) => !knownRef.current!.has(o.id));
    knownRef.current.forEach((id) => ids.add(id));
    knownRef.current = ids;
    if (fresh.length > 0) {
      setAnnouncement(
        `Nuevo pedido de ${fresh[0].customer_name}${fresh.length > 1 ? ` y ${fresh.length - 1} más` : ''}`
      );
      unmute();
    }
  }, [enabled, pendingOrders, unmute]);

  // Ring loop while something is waiting.
  const shouldRing = enabled && started && !muted && pendingCount > 0;
  useEffect(() => {
    if (!shouldRing) return;
    const ring = () => {
      chime();
      try {
        navigator.vibrate?.([350, 150, 350]);
      } catch {
        /* ignore */
      }
    };
    ring();
    const id = window.setInterval(ring, RING_EVERY_MS);
    return () => window.clearInterval(id);
  }, [shouldRing, chime]);

  // Tab title.
  useEffect(() => {
    if (!enabled) return;
    const previous = document.title;
    document.title = pendingCount > 0 ? `(${pendingCount}) Pedidos` : 'Pedidos';
    return () => {
      document.title = previous;
    };
  }, [enabled, pendingCount]);

  // Re-acquire wake lock / audio when coming back to the tab.
  useEffect(() => {
    if (!enabled || !started) return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void requestWakeLock();
      void ctxRef.current?.resume().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [enabled, started, requestWakeLock]);

  useEffect(
    () => () => {
      if (muteTimerRef.current) window.clearTimeout(muteTimerRef.current);
      void lockRef.current?.release().catch(() => undefined);
      void ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
    },
    []
  );

  return {
    started,
    dismissed,
    muted,
    ringing: shouldRing,
    announcement,
    start,
    dismiss,
    mute,
    unmute,
  };
}
