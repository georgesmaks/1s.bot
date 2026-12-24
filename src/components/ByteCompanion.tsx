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
  const gradientId = `byte-core-glow-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    if (mode !== "idle" && mode !== "attention" && mode !== "success") {
      setGesture("none");
      return;
    }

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

  const classes = [
    "byte-character",
    `byte-character--${size}`,
    `byte-character--${mode}`,
    gesture !== "none" ? `byte-character--${gesture}` : "",
    className,
  ].filter(Boolean).join(" ");

  const artwork = (
    <svg
      className="byte-character__sprite"
      viewBox="0 0 96 104"
      role="img"
      aria-label={onActivate ? undefined : "Byte, Syn personal assistant"}
      focusable="false"
      shapeRendering="crispEdges"
    >
      <defs>
        <radialGradient id={gradientId}>
          <stop offset="0" stopColor="#00F477" stopOpacity=".28" />
          <stop offset="1" stopColor="#00F477" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse className="byte-character__shadow" cx="48" cy="91" rx="17" ry="3.5" />
      <circle className="byte-character__aura" cx="48" cy="46" r="37" fill={`url(#${gradientId})`} />

      <g className="byte-character__float">
        <g className="byte-character__fragments" aria-hidden="true">
          <rect x="12" y="28" width="5" height="5" />
          <rect x="76" y="36" width="4" height="4" />
          <rect x="70" y="15" width="3" height="3" />
          <rect x="22" y="65" width="4" height="4" />
          <rect x="67" y="70" width="5" height="5" />
        </g>

        <g className="byte-character__body">
          <rect x="36" y="9" width="16" height="8" />
          <rect x="28" y="17" width="40" height="8" />
          <rect x="20" y="25" width="56" height="8" />
          <rect x="12" y="33" width="72" height="16" />
          <rect x="16" y="49" width="64" height="8" />
          <rect x="24" y="57" width="48" height="8" />
          <rect x="32" y="65" width="32" height="8" />
          <rect x="40" y="73" width="8" height="8" />
          <rect x="80" y="49" width="8" height="8" />
          <rect x="24" y="73" width="8" height="8" />
          <rect className="byte-character__pixel-highlight" x="36" y="9" width="8" height="4" />
          <rect className="byte-character__pixel-highlight" x="20" y="25" width="8" height="4" />
          <rect className="byte-character__pixel-highlight" x="68" y="41" width="8" height="4" />
          <rect className="byte-character__pixel-core" x="44" y="57" width="8" height="8" />
        </g>

        <g className="byte-character__face">
          <g className="byte-character__eye-unit">
            <rect className="byte-character__eye" x="32" y="38" width="8" height="6" />
            <rect className="byte-character__eye-glint" x="34" y="38" width="3" height="2" />
          </g>
          <g className="byte-character__eye-unit">
            <rect className="byte-character__eye" x="56" y="38" width="8" height="6" />
            <rect className="byte-character__eye-glint" x="58" y="38" width="3" height="2" />
          </g>
        </g>

        <g className="byte-character__thinking-pixels" aria-hidden="true">
          <rect x="72" y="24" width="4" height="4" />
          <rect x="80" y="16" width="3" height="3" />
          <rect x="67" y="9" width="3" height="3" />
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
