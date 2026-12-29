'use client';

import type { CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import styles from './empty-state.module.css';

interface Spark {
  id: number;
  label: string;
  dx: string;
  color: string;
}

const SPARK_PRESETS: ReadonlyArray<{ label: string; dx: string; color: string }> = [
  { label: '+1', dx: '-24px', color: '#0e8a73' },
  { label: '100 FCFA', dx: '0px', color: '#9d711c' },
  { label: '= 1 VOTE', dx: '26px', color: '#0e8a73' },
];

interface ImpactRing {
  id: number;
  x: number;
  y: number;
}

type VaultState = 'idle' | 'opening' | 'absorbing' | 'sealed';

const VAULT_STATE_EVENT = 'voteznow:vault-state';
const VAULT_EJECT_EVENT = 'voteznow:vault-eject';

function dispatchVaultState(state: VaultState) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(VAULT_STATE_EVENT, { detail: { state } }));
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * 2D-physics ricocheting bi-metallic `100 FCFA / VOTE` coin.
 * - Bounces organically off all 4 viewport walls with squash-and-stretch & angle perturbation.
 * - Reacts to scroll velocity with kinetic vertical/spin kicks.
 * - Playfully dodges approaching cursors/touches so it never blocks links or buttons.
 * - Tap/click triggers a 3D flip, floating price sparks, and a fresh bounce impulse.
 */
export function ScrollRollingCoin() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLButtonElement>(null);
  const flipTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const sparkIdRef = useRef(0);
  const ringIdRef = useRef(0);
  const physicsRef = useRef<{
    kick: (dvx: number, dvy: number, domega: number) => void;
  } | null>(null);

  const [flipping, setFlipping] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [rings, setRings] = useState<ImpactRing[]>([]);
  const [showToast, setShowToast] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    setEnabled(true);

    let rafId = 0;
    let bounceCount = 0;
    let lastScrollY = window.scrollY;
    let lastImpactAt = 0;
    let phase: 'roaming' | 'approaching' | 'dropping' | 'sealed' = 'roaming';
    let phaseStartedAt = 0;
    let dropStartX = 0;
    let dropStartY = 0;
    let ejectCooldownUntil = 0;
    let ejectCloseTimer: number | null = null;

    const getCoinSize = () => (window.innerWidth >= 960 ? 66 : 54);
    const getBounds = () => {
      const size = getCoinSize();
      return {
        size,
        minX: 8,
        maxX: Math.max(8, window.innerWidth - size - 8),
        minY: 74,
        maxY: Math.max(74, window.innerHeight - size - 16),
      };
    };

    const initialBounds = getBounds();
    const initialSpeed = window.innerWidth >= 960 ? 1.45 : 1.1;
    const initAngle = 0.58 + Math.random() * 0.65;

    const state = {
      x: Math.min(initialBounds.maxX, Math.max(initialBounds.minX, window.innerWidth * 0.78)),
      y: Math.min(initialBounds.maxY, Math.max(initialBounds.minY, window.innerHeight * 0.28)),
      vx: Math.cos(initAngle) * initialSpeed * (Math.random() > 0.5 ? 1 : -1),
      vy: Math.sin(initAngle) * initialSpeed,
      angle: 0,
      omega: 1.4,
      sx: 1,
      sy: 1,
      opacity: 1,
    };

    const applyVisuals = () => {
      const wrap = wrapRef.current;
      const disc = discRef.current;
      if (wrap) {
        wrap.style.transform = `translate3d(${state.x.toFixed(1)}px, ${state.y.toFixed(1)}px, 0)`;
        wrap.style.opacity = state.opacity.toFixed(3);
      }
      if (disc) {
        disc.style.pointerEvents = phase === 'sealed' ? 'none' : 'auto';
        disc.style.transform = `rotate(${state.angle.toFixed(1)}deg) scale(${state.sx.toFixed(3)}, ${state.sy.toFixed(3)})`;
      }
    };

    const ejectFromVault = (vaultEl?: HTMLElement | null) => {
      const b = getBounds();
      const rect = vaultEl?.getBoundingClientRect();
      if (rect) {
        state.x = Math.min(b.maxX, Math.max(b.minX, rect.left + rect.width / 2 - b.size / 2));
        state.y = Math.min(b.maxY, Math.max(b.minY, rect.top + rect.height * 0.22 - b.size / 2));
      }
      state.vx = (Math.random() > 0.5 ? 1 : -1) * 2.4;
      state.vy = -4.2;
      state.omega = (Math.random() > 0.5 ? 1 : -1) * 9.5;
      state.sx = 0.86;
      state.sy = 1.16;
      state.opacity = 1;
      phase = 'roaming';
      ejectCooldownUntil = performance.now() + 2600;
      dispatchVaultState('opening');
      if (ejectCloseTimer) window.clearTimeout(ejectCloseTimer);
      ejectCloseTimer = window.setTimeout(() => {
        if (phase === 'roaming') dispatchVaultState('idle');
      }, 520);
    };

    const emitImpactRing = (cx: number, cy: number) => {
      const now = performance.now();
      if (now - lastImpactAt < 180) return;
      lastImpactAt = now;

      const id = ++ringIdRef.current;
      setRings((prev) => [...prev.slice(-3), { id, x: cx, y: cy }]);
      window.setTimeout(() => {
        setRings((prev) => prev.filter((r) => r.id !== id));
      }, 540);

      bounceCount += 1;
      if (bounceCount % 3 === 0) {
        setShowToast(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setShowToast(false), 1450);
      }
    };

    physicsRef.current = {
      kick: (dvx, dvy, domega) => {
        if (phase !== 'roaming') return;
        state.vx += dvx;
        state.vy += dvy;
        state.omega += domega;
      },
    };

    const perturbVelocity = () => {
      const speed = Math.hypot(state.vx, state.vy) || 1.2;
      const heading = Math.atan2(state.vy, state.vx) + (Math.random() - 0.5) * 0.38;
      state.vx = Math.cos(heading) * speed;
      state.vy = Math.sin(heading) * speed;
    };

    const tick = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const now = performance.now();
      const b = getBounds();
      const vh = window.innerHeight;
      const vault = document.getElementById('vote-cube-vault');
      const vaultRect = vault ? vault.getBoundingClientRect() : null;
      const vaultCenterX = vaultRect ? vaultRect.left + vaultRect.width / 2 : 0;
      const vaultCenterY = vaultRect ? vaultRect.top + vaultRect.height / 2 : 0;

      if (phase === 'roaming') {
        // Trigger coin-into-cube sequence when the 3D Vote Cube enters the sweet spot
        if (
          vaultRect &&
          now > ejectCooldownUntil &&
          vaultCenterY > vh * 0.16 &&
          vaultCenterY < vh * 0.78
        ) {
          phase = 'approaching';
          phaseStartedAt = now;
          dispatchVaultState('opening');
        } else {
          const cruiseSpeed = window.innerWidth >= 960 ? 1.45 : 1.08;
          const minSpeed = window.innerWidth >= 960 ? 0.92 : 0.72;
          const maxSpeed = 6.4;

          state.x += state.vx;
          state.y += state.vy;

          // Left / Right walls
          if (state.x <= b.minX) {
            state.x = b.minX;
            state.vx = Math.abs(state.vx);
            perturbVelocity();
            state.sx = 0.8;
            state.sy = 1.2;
            state.omega = -state.omega * 0.8 + (state.vy >= 0 ? 2.1 : -2.1);
            emitImpactRing(b.minX + 2, state.y + b.size / 2);
          } else if (state.x >= b.maxX) {
            state.x = b.maxX;
            state.vx = -Math.abs(state.vx);
            perturbVelocity();
            state.sx = 0.8;
            state.sy = 1.2;
            state.omega = -state.omega * 0.8 + (state.vy >= 0 ? -2.1 : 2.1);
            emitImpactRing(b.maxX + b.size - 2, state.y + b.size / 2);
          }

          // Top / Bottom walls
          if (state.y <= b.minY) {
            state.y = b.minY;
            state.vy = Math.abs(state.vy);
            perturbVelocity();
            state.sx = 1.2;
            state.sy = 0.8;
            state.omega = state.vx >= 0 ? 2.4 : -2.4;
            emitImpactRing(state.x + b.size / 2, b.minY + 2);
          } else if (state.y >= b.maxY) {
            state.y = b.maxY;
            state.vy = -Math.abs(state.vy);
            perturbVelocity();
            state.sx = 1.2;
            state.sy = 0.8;
            state.omega = state.vx >= 0 ? -2.4 : 2.4;
            emitImpactRing(state.x + b.size / 2, b.maxY + b.size - 2);
          }

          const speed = Math.hypot(state.vx, state.vy);
          if (speed > maxSpeed) {
            const s = maxSpeed / speed;
            state.vx *= s;
            state.vy *= s;
          } else if (speed > cruiseSpeed) {
            state.vx *= 0.988;
            state.vy *= 0.988;
          } else if (speed < minSpeed) {
            const s = minSpeed / Math.max(0.05, speed);
            state.vx *= s;
            state.vy *= s;
          }

          state.angle += state.omega;
          state.omega += (state.vx * 0.95 - state.omega) * 0.03;
          state.sx += (1 - state.sx) * 0.16;
          state.sy += (1 - state.sy) * 0.16;
          state.opacity += (1 - state.opacity) * 0.2;
        }
      } else if (phase === 'approaching') {
        if (!vaultRect || vaultRect.top > vh * 0.92 || vaultRect.bottom < 0) {
          phase = 'roaming';
          dispatchVaultState('idle');
        } else {
          const targetX = vaultCenterX - b.size / 2;
          const targetY = vaultCenterY - vaultRect.height * 0.72 - b.size * 0.4;
          state.x += (targetX - state.x) * 0.14;
          state.y += (targetY - state.y) * 0.14;
          state.angle += state.omega;
          state.omega *= 0.9;
          state.sx += (1 - state.sx) * 0.2;
          state.sy += (1 - state.sy) * 0.2;
          state.opacity = 1;

          const dist = Math.hypot(targetX - state.x, targetY - state.y);
          if (dist < 14 || now - phaseStartedAt > 560) {
            phase = 'dropping';
            phaseStartedAt = now;
            dropStartX = state.x;
            dropStartY = state.y;
            dispatchVaultState('absorbing');
          }
        }
      } else if (phase === 'dropping') {
        if (!vaultRect) {
          phase = 'roaming';
          state.opacity = 1;
          dispatchVaultState('idle');
        } else {
          const t = Math.min(1, (now - phaseStartedAt) / 420);
          const eased = t * t * t;
          const targetX = vaultCenterX - b.size / 2;
          const targetY = vaultCenterY - b.size * 0.36;
          state.x = dropStartX + (targetX - dropStartX) * eased;
          state.y = dropStartY + (targetY - dropStartY) * eased;
          state.angle += 9.5;
          const shrink = 1 - eased * 0.68;
          state.sx = shrink;
          state.sy = shrink;
          state.opacity = Math.max(0, 1 - eased * 1.15);

          if (t >= 1) {
            phase = 'sealed';
            state.opacity = 0;
            dispatchVaultState('sealed');
          }
        }
      } else if (phase === 'sealed') {
        state.opacity = 0;
        // Eject automatically if the user scrolls back up above the cube section
        if (vaultRect && vaultRect.top > vh * 0.88) {
          ejectFromVault(vault);
        }
      }

      applyVisuals();
      rafId = window.requestAnimationFrame(tick);
    };

    const ensureRunning = () => {
      if (!rafId && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      const nextY = window.scrollY;
      const deltaY = nextY - lastScrollY;
      lastScrollY = nextY;
      if (Math.abs(deltaY) < 1 || phase !== 'roaming') return;

      // Rolling downward as user scrolls down, rolling back up when scrolling up
      const kickY = Math.max(-3.6, Math.min(3.6, deltaY * 0.085));
      const kickX = (Math.random() - 0.5) * Math.min(2.4, Math.abs(deltaY) * 0.045);
      state.vx += kickX;
      state.vy += kickY;
      state.omega += Math.max(-9, Math.min(9, deltaY * 0.1));
    };

    const deflectFromPoint = (px: number, py: number, impulse: number) => {
      if (phase !== 'roaming') return;
      const b = getBounds();
      const cx = state.x + b.size / 2;
      const cy = state.y + b.size / 2;
      const dx = cx - px;
      const dy = cy - py;
      const dist = Math.hypot(dx, dy);
      const triggerRadius = b.size * 1.35;
      if (dist < triggerRadius && dist > 1) {
        const nx = dx / dist;
        const ny = dy / dist;
        const strength = 1 - dist / triggerRadius;
        state.vx += nx * strength * impulse;
        state.vy += ny * strength * impulse;
        state.omega += (nx >= 0 ? 1 : -1) * strength * 4.5;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      deflectFromPoint(e.clientX, e.clientY, 0.72);
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      deflectFromPoint(touch.clientX, touch.clientY, 1.35);
    };

    const onResize = () => {
      const b = getBounds();
      state.x = Math.min(b.maxX, Math.max(b.minX, state.x));
      state.y = Math.min(b.maxY, Math.max(b.minY, state.y));
    };

    const onVaultEject = () => {
      if (phase !== 'sealed') return;
      ejectFromVault(document.getElementById('vote-cube-vault'));
      ensureRunning();
    };

    const onVisibility = () => {
      if (!document.hidden) ensureRunning();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener(VAULT_EJECT_EVENT, onVaultEject);
    document.addEventListener('visibilitychange', onVisibility);

    ensureRunning();

    return () => {
      physicsRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (ejectCloseTimer) window.clearTimeout(ejectCloseTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener(VAULT_EJECT_EVENT, onVaultEject);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (!enabled) return null;

  const triggerCoinBurst = () => {
    setFlipping(false);
    window.requestAnimationFrame(() => setFlipping(true));
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => setFlipping(false), 660);

    setShowToast(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setShowToast(false), 1650);

    const ang = Math.random() * Math.PI * 2;
    physicsRef.current?.kick(Math.cos(ang) * 3.8, Math.sin(ang) * 3.8, (Math.random() > 0.5 ? 1 : -1) * 9);

    const created = SPARK_PRESETS.map((preset) => ({
      id: ++sparkIdRef.current,
      ...preset,
    }));
    setSparks((prev) => [...prev.slice(-6), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((s) => s.id));
      setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
    }, 780);
  };

  return (
    <>
      {rings.map((ring) => (
        <span
          key={ring.id}
          className={styles.coinImpactRing}
          style={{ left: ring.x, top: ring.y }}
          aria-hidden="true"
        />
      ))}

      <div ref={wrapRef} className={styles.rollingCoinWrap} aria-hidden="true">
        <div className={styles.rollingCoinStage}>
          {showToast && (
            <span className={styles.coinPriceToast}>100 FCFA / VOTE</span>
          )}
          {sparks.map((spark) => (
            <span
              key={spark.id}
              className={styles.coinSpark}
              style={
                {
                  '--spark-dx': spark.dx,
                  color: spark.color,
                } as CSSProperties
              }
            >
              {spark.label}
            </span>
          ))}
          <span className={flipping ? styles.fcfaCoinFlipping : styles.fcfaCoinFlipIdle}>
            <button
              ref={discRef}
              type="button"
              tabIndex={-1}
              className={styles.fcfaCoin}
              onClick={triggerCoinBurst}
            >
              <span className={styles.fcfaCoinRimTop}>100 FCFA</span>
              <span className={styles.fcfaCoinRingText} />
              <span className={styles.fcfaCoinCore}>
                <span className={styles.fcfaCoinValue}>100</span>
                <span className={styles.fcfaCoinUnit}>/ VOTE</span>
              </span>
              <span className={styles.fcfaCoinRimBottom}>1 VOTE</span>
              <span className={styles.fcfaCoinGlint} />
            </button>
          </span>
        </div>
      </div>
    </>
  );
}

interface KineticParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  baseY: number;
  size: number;
  angle: number;
  spin: number;
  phase: number;
  kind: 'diamond' | 'dot';
}

/**
 * Interactive Hero particle cluster:
 * - Mouse hover: subtle magnetic swirl / gentle scatter wave on fast cursor movement.
 * - Touch / swipe: playful elastic repel so tokens dart away from the user's finger.
 * - Automatically pauses off-screen via IntersectionObserver and honors prefers-reduced-motion.
 */
export function HeroKineticField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || prefersReducedMotion()) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let inView = true;
    let particles: KineticParticle[] = [];

    const pointer = {
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      speed: 0,
      active: false,
      mode: 'mouse' as 'mouse' | 'touch',
    };

    const seedParticles = (w: number, h: number) => {
      const count = w < 768 ? 24 : 42;
      const list: KineticParticle[] = [];
      for (let i = 0; i < count; i++) {
        const bx = Math.random() * w;
        const by = Math.random() * h;
        const kind: KineticParticle['kind'] = Math.random() < 0.45 ? 'diamond' : 'dot';
        list.push({
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          baseX: bx,
          baseY: by,
          size: 3 + Math.random() * 3,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.02,
          phase: Math.random() * Math.PI * 2,
          kind,
        });
      }
      particles = list;
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles(width, height);
    };

    const drawFrame = (time: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }

      const t = time * 0.001;
      ctx.clearRect(0, 0, width, height);

      const radius = pointer.mode === 'touch' ? 132 : 145;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const homeX = p.baseX + Math.sin(t * 0.7 + p.phase) * 14;
        const homeY = p.baseY + Math.cos(t * 0.55 + p.phase * 1.3) * 12;

        // Gentle spring pull back to home drift
        p.vx += (homeX - p.x) * 0.02;
        p.vy += (homeY - p.y) * 0.02;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist < radius && dist > 0.5) {
            const nx = dx / dist;
            const ny = dy / dist;
            const strength = 1 - dist / radius;

            if (pointer.mode === 'touch' || pointer.speed > 9) {
              // Playful repel / dart away on finger touch or fast cursor sweep
              const impulse = pointer.mode === 'touch' ? 2.4 : 1.55;
              p.vx += nx * strength * impulse;
              p.vy += ny * strength * impulse;
              p.spin += strength * 0.006 * (i % 2 === 0 ? 1 : -1);
            } else {
              // Slow mouse hover: subtle magnetic swirl orbiting the cursor
              p.vx += (-ny * 0.42 + -nx * 0.14) * strength;
              p.vy += (nx * 0.42 + -ny * 0.14) * strength;
            }
          }
        }

        // Elastic damping
        p.vx *= 0.89;
        p.vy *= 0.89;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        p.spin *= 0.992;
      }

      // Delicate connecting hairlines between nearby particles
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 96) {
            const alpha = (1 - dist / 96) * 0.2;
            ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw particles: luminous emerald vote diamonds & subtle slate dots
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        if (p.kind === 'diamond') {
          const s = p.size;
          ctx.fillStyle = 'rgba(52, 211, 153, 0.34)';
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.72)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
          ctx.fill();
        }

        ctx.restore();
      }

      pointer.speed *= 0.85;
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const ensureRunning = () => {
      if (inView && !rafId) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const setPointer = (clientX: number, clientY: number, mode: 'mouse' | 'touch') => {
      const rect = host.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (pointer.active) {
        pointer.speed = Math.hypot(x - pointer.prevX, y - pointer.prevY);
      } else {
        pointer.speed = 0;
      }
      pointer.prevX = x;
      pointer.prevY = y;
      pointer.x = x;
      pointer.y = y;
      pointer.mode = mode;
      pointer.active = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setPointer(e.clientX, e.clientY, 'mouse');
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      setPointer(touch.clientX, touch.clientY, 'touch');
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      setPointer(touch.clientX, touch.clientY, 'touch');
    };
    const onTouchEnd = () => {
      pointer.active = false;
    };

    resize();

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (inView) ensureRunning();
            },
            { threshold: 0.01 },
          )
        : null;
    observer?.observe(canvas);

    window.addEventListener('resize', resize, { passive: true });
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });
    host.addEventListener('touchstart', onTouchStart, { passive: true });
    host.addEventListener('touchmove', onTouchMove, { passive: true });
    host.addEventListener('touchend', onTouchEnd, { passive: true });
    host.addEventListener('touchcancel', onTouchEnd, { passive: true });

    ensureRunning();

    return () => {
      observer?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('touchstart', onTouchStart);
      host.removeEventListener('touchmove', onTouchMove);
      host.removeEventListener('touchend', onTouchEnd);
      host.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.heroKineticCanvas} aria-hidden="true" />;
}

const CUBE_FACES: ReadonlyArray<{
  key: string;
  className: string;
  num: string;
  sub: string;
  accent?: boolean;
}> = [
  { key: 'front', className: styles.cubeFront, num: '100 FCFA', sub: 'PER VOTE', accent: true },
  { key: 'back', className: styles.cubeBack, num: 'MTN MoMo', sub: 'DIRECT PAY' },
  { key: 'right', className: styles.cubeRight, num: 'ORANGE', sub: 'MONEY' },
  { key: 'left', className: styles.cubeLeft, num: 'LIVE', sub: 'RANKINGS', accent: true },
  { key: 'top', className: styles.cubeTop, num: '8 THEMES', sub: 'TAKEOVER' },
  { key: 'bottom', className: styles.cubeBottom, num: 'KRENUX', sub: 'VERIFIED', accent: true },
];

/**
 * Resend-inspired interactive 3D obsidian & emerald glass Vote Cube.
 * - Pure CSS preserve-3d (zero WebGL bundle cost, 60fps on mobile).
 * - Smooth inertial auto-rotation + drag-to-spin (mouse & touch) + subtle parallax.
 * - Automatically pauses off-screen via IntersectionObserver.
 */
export function ResendVoteCube() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);
  const vaultStateRef = useRef<VaultState>('idle');
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultSealed, setVaultSealed] = useState(false);
  const [sealFlash, setSealFlash] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const cube = cubeRef.current;
    if (!stage || !cube) return;

    if (prefersReducedMotion()) {
      cube.style.transform = 'rotateX(-22deg) rotateY(32deg)';
      return;
    }

    let rafId = 0;
    let inView = true;
    let rx = -20;
    let ry = 28;
    let vx = 0;
    let vy = 0.28;
    let dragging = false;
    let movedDist = 0;
    let lastX = 0;
    let lastY = 0;
    let flashTimer: number | null = null;

    const tick = () => {
      if (!inView || document.hidden) {
        rafId = 0;
        return;
      }

      if (!dragging) {
        const vs = vaultStateRef.current;
        if (vs === 'opening' || vs === 'absorbing') {
          // Present the hinged top lid cleanly toward the viewer while coin drops in
          rx += (-30 - rx) * 0.1;
          ry += vy * 0.25;
          vy *= 0.92;
        } else {
          rx += vx;
          ry += vy;
          vx *= 0.96;
          vy += (0.28 - vy) * 0.025;
          if (Math.abs(vx) < 0.05) {
            rx += (-20 + Math.sin(performance.now() * 0.0007) * 9 - rx) * 0.02;
          }
        }
      }

      cube.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      rafId = window.requestAnimationFrame(tick);
    };

    const ensureRunning = () => {
      if (inView && !document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVaultState = (e: Event) => {
      const next = (e as CustomEvent<{ state: VaultState }>).detail?.state;
      if (!next) return;
      vaultStateRef.current = next;
      setVaultOpen(next === 'opening' || next === 'absorbing');
      setVaultSealed(next === 'sealed');

      if (next === 'sealed') {
        // Celebratory lid-snap spin + flash ring
        vy = 3.4;
        setSealFlash(false);
        window.requestAnimationFrame(() => setSealFlash(true));
        if (flashTimer) window.clearTimeout(flashTimer);
        flashTimer = window.setTimeout(() => setSealFlash(false), 960);
      }
      ensureRunning();
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      movedDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      vx = 0;
      vy = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      movedDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      ry += dx * 0.55;
      rx -= dy * 0.45;
      vy = Math.max(-4.5, Math.min(4.5, dx * 0.22));
      vx = Math.max(-3.5, Math.min(3.5, -dy * 0.18));
      ensureRunning();
    };

    const onPointerUp = () => {
      if (dragging && movedDist < 6 && vaultStateRef.current === 'sealed') {
        window.dispatchEvent(new CustomEvent(VAULT_EJECT_EVENT));
      }
      dragging = false;
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (inView) ensureRunning();
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(stage);

    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener(VAULT_STATE_EVENT, onVaultState);
    document.addEventListener('visibilitychange', ensureRunning);

    ensureRunning();

    return () => {
      observer?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      if (flashTimer) window.clearTimeout(flashTimer);
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener(VAULT_STATE_EVENT, onVaultState);
      document.removeEventListener('visibilitychange', ensureRunning);
    };
  }, []);

  return (
    <div className={styles.cubeWrapper}>
      <div
        id="vote-cube-vault"
        ref={stageRef}
        className={styles.cubeStage}
        data-vault-open={vaultOpen ? 'true' : 'false'}
        data-vault-sealed={vaultSealed ? 'true' : 'false'}
        role="img"
        aria-label="Interactive 3D VotezNow vault cube: drag to spin"
      >
        <span className={styles.cubeGlow} aria-hidden="true" />
        {sealFlash && (
          <>
            <span className={styles.cubeSealRing} aria-hidden="true" />
            <span className={styles.cubeSealBurst} aria-hidden="true">
              +1 VOTE · 100 FCFA
            </span>
          </>
        )}
        <div ref={cubeRef} className={styles.cube3d}>
          <span className={styles.cubeInnerCore} aria-hidden="true" />
          {CUBE_FACES.map((face) =>
            face.key === 'top' ? (
              <div key={face.key} className={styles.cubeLidPivot}>
                <div className={`${styles.cubeFace} ${styles.cubeLidFace}`}>
                  <span className={styles.cubeFaceNum}>{face.num}</span>
                  <span className={styles.cubeFaceSub}>{face.sub}</span>
                </div>
              </div>
            ) : (
              <div key={face.key} className={`${styles.cubeFace} ${face.className}`}>
                <span
                  className={face.accent ? styles.cubeFaceNumAccent : styles.cubeFaceNum}
                >
                  {face.num}
                </span>
                <span className={styles.cubeFaceSub}>{face.sub}</span>
              </div>
            ),
          )}
        </div>
      </div>
      <span className={styles.cubeHint}>
        {vaultSealed ? '100 FCFA deposited · Tap to eject' : vaultOpen ? 'Vault open...' : 'Drag to spin'}
      </span>
    </div>
  );
}

const STREAM_EVENTS: ReadonlyArray<{
  status: string;
  votes: string;
  channel: string;
  amount: string;
  latency: string;
}> = [
  { status: 'VERIFIED', votes: '+10 VOTES', channel: 'MTN MoMo', amount: '1,000 FCFA', latency: '0.4s' },
  { status: 'VERIFIED', votes: '+5 VOTES', channel: 'Orange Money', amount: '500 FCFA', latency: '0.3s' },
  { status: 'VERIFIED', votes: '+25 VOTES', channel: 'MTN MoMo', amount: '2,500 FCFA', latency: '0.5s' },
  { status: 'SETTLED', votes: 'PAYOUT', channel: 'Organiser Wallet', amount: 'FCFA', latency: 'OK' },
  { status: 'VERIFIED', votes: '+50 VOTES', channel: 'Orange Money', amount: '5,000 FCFA', latency: '0.4s' },
  { status: 'VERIFIED', votes: '+15 VOTES', channel: 'MTN MoMo', amount: '1,500 FCFA', latency: '0.3s' },
];

/**
 * Resend-inspired live verification stream proving instant server-side Mobile Money counting.
 */
export function LiveVoteStream() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = wrapRef.current;
    if (!el) return;

    let inView = true;
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(el);

    const id = window.setInterval(() => {
      if (!inView || document.hidden) return;
      setCursor((c) => (c + 1) % STREAM_EVENTS.length);
    }, 2600);

    return () => {
      observer?.disconnect();
      window.clearInterval(id);
    };
  }, []);

  const rows = [0, 1, 2].map((offset) => {
    const idx = (cursor + offset) % STREAM_EVENTS.length;
    return { key: `${cursor}-${offset}-${idx}`, ...STREAM_EVENTS[idx] };
  });

  return (
    <div ref={wrapRef} className={styles.voteStreamWrap} aria-hidden="true">
      <div className={styles.voteStreamHead}>
        <span className={styles.voteStreamTitle}>LEDGER // SERVER-VERIFIED STREAM</span>
        <span className={styles.voteStreamRate}>100 FCFA / VOTE</span>
      </div>
      <div className={styles.voteStreamList}>
        {rows.map((row, idx) => (
          <div
            key={row.key}
            className={`${styles.voteStreamRow} ${idx === 0 ? styles.voteStreamRowNew : ''}`}
          >
            <span
              className={
                row.status === 'SETTLED'
                  ? styles.voteStreamBadgeSettled
                  : styles.voteStreamBadge
              }
            >
              {row.status}
            </span>
            <span className={styles.voteStreamMain}>{row.votes}</span>
            <span className={styles.voteStreamMeta}>{row.channel}</span>
            <span className={styles.voteStreamAmount}>{row.amount}</span>
            <span className={styles.voteStreamLatency}>{row.latency}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
