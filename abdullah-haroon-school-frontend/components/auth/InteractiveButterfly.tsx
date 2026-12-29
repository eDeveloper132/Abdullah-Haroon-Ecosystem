"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

export type ButterflyAnchorId = "top" | "login-tab" | "signup-tab" | "submit-btn";

export interface ButterflyHandle {
  flyTo: (anchor: ButterflyAnchorId, onLand?: () => void) => void;
  snapTo: (anchor: ButterflyAnchorId) => void;
}

interface SparkleDot {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
}

interface LandingRing {
  id: number;
  x: number;
  y: number;
}

interface InteractiveButterflyProps {
  stageRef: React.RefObject<HTMLDivElement | null>;
  anchorRefs: Record<ButterflyAnchorId, React.RefObject<HTMLElement | null>>;
  initialAnchor?: ButterflyAnchorId;
}

const PERCH_TILT_DEG: Record<ButterflyAnchorId, number> = {
  top: -6,
  "login-tab": -9,
  "signup-tab": 9,
  "submit-btn": -5,
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const InteractiveButterfly = forwardRef<
  ButterflyHandle,
  InteractiveButterflyProps
>(function InteractiveButterfly(
  { stageRef, anchorRefs, initialAnchor = "top" },
  ref
) {
  const [position, setPosition] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const [rotation, setRotation] = useState<number>(PERCH_TILT_DEG[initialAnchor]);
  const [flightState, setFlightState] = useState<"perched" | "flying">("perched");
  const [scale, setScale] = useState<number>(1);
  const [sparkles, setSparkles] = useState<SparkleDot[]>([]);
  const [landingRing, setLandingRing] = useState<LandingRing | null>(null);

  const currentAnchorRef = useRef<ButterflyAnchorId>(initialAnchor);
  const currentPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const postLandTimerRef = useRef<number | null>(null);
  const sparkleIdRef = useRef<number>(1);
  const isFlyingRef = useRef<boolean>(false);

  const getAnchorCoordinates = useCallback(
    (anchor: ButterflyAnchorId): { x: number; y: number } | null => {
      const stageEl = stageRef.current;
      const targetEl = anchorRefs[anchor]?.current;
      if (!stageEl || !targetEl) return null;

      const stageRect = stageEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      if (anchor === "top") {
        return {
          x: targetRect.left - stageRect.left + targetRect.width / 2,
          y: targetRect.top - stageRect.top - 4,
        };
      }

      if (anchor === "submit-btn") {
        // Sit gracefully on the upper-right crest of the primary button so label remains clear
        return {
          x: targetRect.left - stageRect.left + targetRect.width * 0.78,
          y: targetRect.top - stageRect.top - 4,
        };
      }

      // Sign-In or Sign-Up tab buttons: sit neatly on the top rim of the clicked button
      const xRatio = anchor === "login-tab" ? 0.24 : 0.76;
      return {
        x: targetRect.left - stageRect.left + targetRect.width * xRatio,
        y: targetRect.top - stageRect.top - 5,
      };
    },
    [anchorRefs, stageRef]
  );

  const cancelPendingMotion = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (postLandTimerRef.current !== null) {
      window.clearTimeout(postLandTimerRef.current);
      postLandTimerRef.current = null;
    }
    isFlyingRef.current = false;
  }, []);

  const syncToCurrentAnchor = useCallback(() => {
    if (isFlyingRef.current) return;
    const coords = getAnchorCoordinates(currentAnchorRef.current);
    if (!coords) return;
    currentPosRef.current = coords;
    setPosition({ x: coords.x, y: coords.y, visible: true });
    setRotation(PERCH_TILT_DEG[currentAnchorRef.current]);
  }, [getAnchorCoordinates]);

  const spawnSparkle = useCallback((x: number, y: number, idx: number) => {
    const palette = ["#10b981", "#f59e0b", "#6366f1", "#14b8a6"];
    const id = sparkleIdRef.current++;
    const dot: SparkleDot = {
      id,
      x: x + (idx % 2 === 0 ? -5 : 5),
      y: y + (idx % 2 === 0 ? 4 : -3),
      color: palette[idx % palette.length],
      size: idx % 2 === 0 ? 6 : 4,
    };
    setSparkles((prev) => [...prev.slice(-6), dot]);
    window.setTimeout(() => {
      setSparkles((prev) => prev.filter((item) => item.id !== id));
    }, 480);
  }, []);

  const triggerLandingRipple = useCallback((x: number, y: number) => {
    const id = sparkleIdRef.current++;
    setLandingRing({ id, x, y });
    window.setTimeout(() => {
      setLandingRing((prev) => (prev && prev.id === id ? null : prev));
    }, 540);
  }, []);

  const snapTo = useCallback(
    (anchor: ButterflyAnchorId) => {
      cancelPendingMotion();
      currentAnchorRef.current = anchor;
      const coords = getAnchorCoordinates(anchor);
      if (!coords) return;
      currentPosRef.current = coords;
      setPosition({ x: coords.x, y: coords.y, visible: true });
      setRotation(PERCH_TILT_DEG[anchor]);
      setScale(1);
      setFlightState("perched");
    },
    [cancelPendingMotion, getAnchorCoordinates]
  );

  const flyTo = useCallback(
    (anchor: ButterflyAnchorId, onLand?: () => void) => {
      cancelPendingMotion();

      const targetCoords = getAnchorCoordinates(anchor);
      if (!targetCoords) {
        currentAnchorRef.current = anchor;
        onLand?.();
        return;
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        currentAnchorRef.current = anchor;
        currentPosRef.current = targetCoords;
        setPosition({ x: targetCoords.x, y: targetCoords.y, visible: true });
        setRotation(PERCH_TILT_DEG[anchor]);
        setFlightState("perched");
        onLand?.();
        return;
      }

      const start = { ...currentPosRef.current };
      const end = targetCoords;
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const dist = Math.hypot(dx, dy);

      currentAnchorRef.current = anchor;
      isFlyingRef.current = true;
      setFlightState("flying");

      // Playful quick hop if already sitting on the same button
      const isSameSpot = dist < 10;
      const duration = isSameSpot
        ? 210
        : Math.min(430, Math.max(270, Math.round(dist * 1.1)));

      const arcLift = isSameSpot
        ? 26
        : Math.min(84, Math.max(36, dist * 0.35));
      const sideCurve = isSameSpot
        ? 10
        : dx >= 0
        ? Math.min(34, dist * 0.14)
        : -Math.min(34, dist * 0.14);

      const ctrl = {
        x: (start.x + end.x) / 2 + sideCurve,
        y: Math.min(start.y, end.y) - arcLift,
      };

      const finalTilt = PERCH_TILT_DEG[anchor];
      const sparkleSteps = [0.22, 0.44, 0.66, 0.84];
      let nextSparkleIdx = 0;
      let startTime: number | null = null;

      const step = (timestamp: number) => {
        if (startTime === null) startTime = timestamp;
        const rawT = Math.min(1, (timestamp - startTime) / duration);
        const t = easeInOutCubic(rawT);
        const inv = 1 - t;

        // Quadratic Bezier point
        const x = inv * inv * start.x + 2 * inv * t * ctrl.x + t * t * end.x;
        const y = inv * inv * start.y + 2 * inv * t * ctrl.y + t * t * end.y;

        // Tangent vector for natural flight heading
        const tx = 2 * inv * (ctrl.x - start.x) + 2 * t * (end.x - ctrl.x);
        const ty = 2 * inv * (ctrl.y - start.y) + 2 * t * (end.y - ctrl.y);
        const headingDeg = (Math.atan2(ty, tx) * 180) / Math.PI + 90;

        // Keep tilt graceful and blend cleanly into the cozy landing tilt
        const clampedHeading = Math.max(-42, Math.min(42, headingDeg * 0.45));
        const settleBlend = rawT > 0.72 ? (rawT - 0.72) / 0.28 : 0;
        const currentRot =
          clampedHeading * (1 - settleBlend) + finalTilt * settleBlend;

        // Slight lift scale at mid-flight for depth illusion
        const altitudeScale = 1 + Math.sin(rawT * Math.PI) * 0.16;

        currentPosRef.current = { x, y };
        setPosition({ x, y, visible: true });
        setRotation(currentRot);
        setScale(altitudeScale);

        if (
          !isSameSpot &&
          nextSparkleIdx < sparkleSteps.length &&
          rawT >= sparkleSteps[nextSparkleIdx]
        ) {
          spawnSparkle(x, y, nextSparkleIdx);
          nextSparkleIdx += 1;
        }

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          isFlyingRef.current = false;
          currentPosRef.current = end;
          setPosition({ x: end.x, y: end.y, visible: true });
          setRotation(finalTilt);
          setScale(1);
          setFlightState("perched");
          triggerLandingRipple(end.x, end.y + 5);

          // Tiny crisp landing beat so the user clearly sees the butterfly sit on the button
          // right before the button's action fires.
          postLandTimerRef.current = window.setTimeout(() => {
            postLandTimerRef.current = null;
            onLand?.();
          }, 75);
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [cancelPendingMotion, getAnchorCoordinates, spawnSparkle, triggerLandingRipple]
  );

  useImperativeHandle(ref, () => ({ flyTo, snapTo }), [flyTo, snapTo]);

  useEffect(() => {
    const initialFrame = window.requestAnimationFrame(() => {
      syncToCurrentAnchor();
    });

    const stageEl = stageRef.current;
    let observer: ResizeObserver | null = null;
    if (stageEl && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        syncToCurrentAnchor();
      });
      observer.observe(stageEl);
    }

    const handleResize = () => syncToCurrentAnchor();
    window.addEventListener("resize", handleResize);

    return () => {
      window.cancelAnimationFrame(initialFrame);
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
      cancelPendingMotion();
    };
  }, [cancelPendingMotion, stageRef, syncToCurrentAnchor]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-visible select-none"
    >
      {/* Flight sparkle trail */}
      {sparkles.map((dot) => (
        <span
          key={dot.id}
          className="butterfly-sparkle absolute rounded-full"
          style={{
            left: `${dot.x}px`,
            top: `${dot.y}px`,
            width: `${dot.size}px`,
            height: `${dot.size}px`,
            backgroundColor: dot.color,
            boxShadow: `0 0 8px ${dot.color}`,
          }}
        />
      ))}

      {/* Crisp landing ripple where the butterfly touches down */}
      {landingRing && (
        <span
          key={landingRing.id}
          className="butterfly-landing-ripple absolute w-6 h-6 rounded-full border-2 border-emerald-400/80"
          style={{
            left: `${landingRing.x}px`,
            top: `${landingRing.y}px`,
          }}
        />
      )}

      {/* Animated vector butterfly */}
      <div
        className={`absolute top-0 left-0 will-change-transform ${
          flightState === "flying" ? "butterfly-flying" : "butterfly-perched"
        }`}
        style={{
          opacity: position.visible ? 1 : 0,
          transform: `translate3d(${position.x}px, ${position.y}px, 0) translate(-50%, -62%) rotate(${rotation.toFixed(
            2
          )}deg) scale(${scale.toFixed(3)})`,
          transition: position.visible ? "opacity 180ms ease-out" : "none",
          filter:
            flightState === "flying"
              ? "drop-shadow(0 12px 10px rgba(15, 23, 42, 0.22))"
              : "drop-shadow(0 4px 5px rgba(15, 23, 42, 0.24))",
        }}
      >
        <div className="butterfly-body-bob">
          <svg
            width="54"
            height="46"
            viewBox="0 0 64 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="overflow-visible"
          >
            <defs>
              <linearGradient
                id="lnh-wing-upper-l"
                x1="6"
                y1="6"
                x2="31"
                y2="30"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="52%" stopColor="#0d9488" />
                <stop offset="100%" stopColor="#4338ca" />
              </linearGradient>
              <linearGradient
                id="lnh-wing-upper-r"
                x1="58"
                y1="6"
                x2="33"
                y2="30"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="52%" stopColor="#0d9488" />
                <stop offset="100%" stopColor="#4338ca" />
              </linearGradient>
              <linearGradient
                id="lnh-wing-lower"
                x1="16"
                y1="28"
                x2="32"
                y2="49"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="55%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#3730a3" />
              </linearGradient>
              <linearGradient
                id="lnh-body"
                x1="32"
                y1="14"
                x2="32"
                y2="46"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>

            {/* Left Wings */}
            <g className="butterfly-wing-left">
              {/* Upper Left Forewing */}
              <path
                d="M31 25 C24 10, 9 4, 5 14 C2 22, 11 31, 30 30 Z"
                fill="url(#lnh-wing-upper-l)"
                stroke="#0f172a"
                strokeOpacity="0.22"
                strokeWidth="0.9"
              />
              {/* Lower Left Hindwing */}
              <path
                d="M30 30 C18 31, 10 38, 15 46 C20 52, 28 45, 31 35 Z"
                fill="url(#lnh-wing-lower)"
                stroke="#0f172a"
                strokeOpacity="0.2"
                strokeWidth="0.8"
              />
              {/* Iridescent Accent Spots */}
              <circle cx="14" cy="17" r="3.1" fill="#fef08a" fillOpacity="0.85" />
              <circle cx="21" cy="23" r="1.8" fill="#ffffff" fillOpacity="0.7" />
              <circle cx="20" cy="40" r="2.2" fill="#fef3c7" fillOpacity="0.8" />
            </g>

            {/* Right Wings */}
            <g className="butterfly-wing-right">
              {/* Upper Right Forewing */}
              <path
                d="M33 25 C40 10, 55 4, 59 14 C62 22, 53 31, 34 30 Z"
                fill="url(#lnh-wing-upper-r)"
                stroke="#0f172a"
                strokeOpacity="0.22"
                strokeWidth="0.9"
              />
              {/* Lower Right Hindwing */}
              <path
                d="M34 30 C46 31, 54 38, 49 46 C44 52, 36 45, 33 35 Z"
                fill="url(#lnh-wing-lower)"
                stroke="#0f172a"
                strokeOpacity="0.2"
                strokeWidth="0.8"
              />
              {/* Iridescent Accent Spots */}
              <circle cx="50" cy="17" r="3.1" fill="#fef08a" fillOpacity="0.85" />
              <circle cx="43" cy="23" r="1.8" fill="#ffffff" fillOpacity="0.7" />
              <circle cx="44" cy="40" r="2.2" fill="#fef3c7" fillOpacity="0.8" />
            </g>

            {/* Antennae */}
            <path
              d="M30.8 18 C29 11, 25 8, 22 8"
              stroke="#0f172a"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <circle cx="21.5" cy="8" r="1.35" fill="#f59e0b" />
            <path
              d="M33.2 18 C35 11, 39 8, 42 8"
              stroke="#0f172a"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <circle cx="42.5" cy="8" r="1.35" fill="#f59e0b" />

            {/* Thorax & Abdomen */}
            <ellipse cx="32" cy="21" rx="2.6" ry="3.2" fill="#0f172a" />
            <rect x="30" y="22.5" width="4" height="19.5" rx="2" fill="url(#lnh-body)" />
            <ellipse cx="32" cy="26" rx="1" ry="2.2" fill="#34d399" fillOpacity="0.65" />
          </svg>
        </div>
      </div>
    </div>
  );
});
