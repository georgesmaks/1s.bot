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
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    let nextGestureTimer = 0;
    let releaseTimer = 0;
    let secondBlinkTimer = 0;
    let disposed = false;

    const schedule = () => {
      nextGestureTimer = window.setTimeout(() => {
        if (disposed) return;
        const nextGesture = getByteIdleGesture();
        setGesture(nextGesture);
        if (nextGesture === "double-blink") {
          secondBlinkTimer = window.setTimeout(() => {
            if (!disposed) setGesture("blink");
          }, 210);
        }
        releaseTimer = window.setTimeout(() => {
          if (!disposed) setGesture("none");
        }, nextGesture === "double-blink" ? 430 : 155);
        schedule();
      }, getByteIdleDelay());
    };

    schedule();
    return () => {
      disposed = true;
      window.clearTimeout(nextGestureTimer);
      window.clearTimeout(releaseTimer);
      window.clearTimeout(secondBlinkTimer);
    };
  }, [mode]);

  const activeGesture = mode === "idle" || mode === "attention" || mode === "success" ? gesture : "none";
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
      viewBox="0 0 88 88"
      role="img"
      aria-label={onActivate ? undefined : "Byte, Syn personal assistant"}
      focusable="false"
    >
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#00E676" stopOpacity=".2" />
          <stop offset="1" stopColor="#00E676" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="byte-character__shadow" cx="44" cy="76" rx="17" ry="3" />
      <circle className="byte-character__aura" cx="44" cy="40" r="35" fill={`url(#${gradientId})`} />
      <g className="byte-character__float">
        <g className="byte-character__body">
          <rect x="32" y="8" width="24" height="8" rx="3" />
          <rect x="20" y="16" width="48" height="8" rx="3" />
          <rect x="12" y="24" width="64" height="32" rx="8" />
          <rect x="20" y="56" width="48" height="8" rx="3" />
          <rect x="32" y="64" width="24" height="5" rx="2.5" />
          <rect className="byte-character__pixel-core" x="40" y="57" width="8" height="5" rx="2" />
        </g>
        <g className="byte-character__face">
          <g className="byte-character__eye-unit">
            <circle className="byte-character__eye" cx="31" cy="39" r="4.5" />
            <circle className="byte-character__eye-glint" cx="32.5" cy="37.5" r="1.2" />
          </g>
          <g className="byte-character__eye-unit">
            <circle className="byte-character__eye" cx="57" cy="39" r="4.5" />
            <circle className="byte-character__eye-glint" cx="58.5" cy="37.5" r="1.2" />
          </g>
          <path className="byte-character__smile" d="M39 48 Q44 52 49 48" />
        </g>
        <g className="byte-character__thinking-pixels" aria-hidden="true">
          <rect x="70" y="17" width="5" height="5" rx="1.5" />
          <rect x="77" y="9" width="4" height="4" rx="1" />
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
