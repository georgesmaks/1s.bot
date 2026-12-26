"use client";

import { useEffect, useId, useState } from "react";
import { getByteIdleDelay, getByteIdleGesture, type ByteIdleGesture } from "@/lib/byte-motion";

export type ByteMode = "idle" | "attention" | "thinking" | "success" | "error";
type ByteSize = "hero" | "compact";

type ByteCompanionProps = {
  mode?: ByteMode;
  size?: ByteSize;
  className?: string;
  onActivate?: () => void;
};

export default function ByteCompanion({
  mode = "idle",
  size = "compact",
  className = "",
  onActivate,
}: ByteCompanionProps) {
  const [gesture, setGesture] = useState<ByteIdleGesture | "none">("none");
  const gradientId = `byte-soft-glow-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    if (mode !== "idle" && mode !== "attention") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let nextGestureTimer = 0;
    let releaseTimer = 0;
    let secondBlinkTimer = 0;
    let disposed = false;

    const clearTimers = () => {
      window.clearTimeout(nextGestureTimer);
      window.clearTimeout(releaseTimer);
      window.clearTimeout(secondBlinkTimer);
    };

    const schedule = () => {
      if (disposed || motionQuery.matches) return;
      nextGestureTimer = window.setTimeout(() => {
        if (disposed || motionQuery.matches) return;
        const nextGesture = getByteIdleGesture();
        setGesture(nextGesture);
        if (nextGesture === "double-blink") {
          secondBlinkTimer = window.setTimeout(() => {
            if (!disposed && !motionQuery.matches) setGesture("blink");
          }, 210);
        }
        releaseTimer = window.setTimeout(() => {
          if (!disposed) setGesture("none");
        }, nextGesture === "double-blink" ? 430 : 155);
        schedule();
      }, getByteIdleDelay());
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      clearTimers();
      if (event.matches) {
        setGesture("none");
      } else {
        schedule();
      }
    };

    motionQuery.addEventListener("change", handleMotionChange);
    if (!motionQuery.matches) schedule();

    return () => {
      disposed = true;
      motionQuery.removeEventListener("change", handleMotionChange);
      clearTimers();
    };
  }, [mode]);

  const activeGesture = mode === "idle" || mode === "attention" ? gesture : "none";
  const classes = [
    "byte-character",
    `byte-character--${size}`,
    `byte-character--${mode}`,
    activeGesture !== "none" ? `byte-character--${activeGesture}` : "",
    className,
  ].filter(Boolean).join(" ");

  const artwork = (
    <svg
      className="byte-character__sprite"
      viewBox="0 0 64 64"
      role={onActivate ? undefined : "img"}
      aria-label={onActivate ? undefined : "Byte, Syn personal assistant"}
      aria-hidden={onActivate ? true : undefined}
      focusable="false"
      shapeRendering="crispEdges"
    >
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#00E676" stopOpacity=".16" />
          <stop offset="1" stopColor="#00E676" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="byte-character__shadow" cx="31" cy="57" rx="13" ry="2.5" />
      <circle className="byte-character__aura" cx="31" cy="30" r="24" fill={`url(#${gradientId})`} />
      <g className="byte-character__float">
        <g className="byte-character__body">
          <path d="M24 8h12v4h8v8h4v8h4v12h-8v8h-8v4H20v-4h-8v-8H8V24h4v-8h8v-4h4z" />
          <rect className="byte-character__pixel-core" x="28" y="48" width="8" height="4" />
        </g>
        <g className="byte-character__face">
          <g className="byte-character__eye-unit">
            <rect className="byte-character__eye" x="20" y="27" width="4" height="5" rx="1" />
            <rect className="byte-character__eye-glint" x="21" y="27" width="1.5" height="1.5" />
          </g>
          <g className="byte-character__eye-unit">
            <rect className="byte-character__eye" x="36" y="27" width="4" height="5" rx="1" />
            <rect className="byte-character__eye-glint" x="37" y="27" width="1.5" height="1.5" />
          </g>
          <path className="byte-character__smile" d="M27 39h4v2h4v-2h4" />
        </g>
        <g className="byte-character__thinking-pixels" aria-hidden="true">
          <rect x="48" y="12" width="4" height="4" />
          <rect x="52" y="8" width="3" height="3" />
        </g>
      </g>
    </svg>
  );

  if (onActivate) {
    return (
      <button
        type="button"
        className={`${classes} byte-character--interactive`}
        onClick={onActivate}
        aria-label="Open Byte, Syn personal assistant"
        title="Open Byte"
      >
        {artwork}
      </button>
    );
  }

  return <span className={classes}>{artwork}</span>;
}
