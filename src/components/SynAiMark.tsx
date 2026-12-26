"use client";

import { useId } from "react";

type SynAiMarkProps = { size?: "hero" | "compact" };

export default function SynAiMark({ size = "compact" }: SynAiMarkProps) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={`syn-ai-mark syn-ai-mark--${size}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <defs>
          <radialGradient id={`syn-orb-core-${id}`} cx="35%" cy="28%" r="72%">
            <stop offset="0" stopColor="#D8FFE8" />
            <stop offset=".24" stopColor="#39F58D" />
            <stop offset=".68" stopColor="#087C45" />
            <stop offset="1" stopColor="#041B10" />
          </radialGradient>
          <filter id={`syn-orb-glow-${id}`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <clipPath id={`syn-orb-clip-${id}`}><circle cx="32" cy="32" r="19" /></clipPath>
        </defs>
        <circle cx="32" cy="32" r="22" fill="#00E676" opacity=".14" filter={`url(#syn-orb-glow-${id})`} />
        <circle cx="32" cy="32" r="19" fill={`url(#syn-orb-core-${id})`} stroke="#76FFB1" strokeOpacity=".8" strokeWidth="1" />
        <g clipPath={`url(#syn-orb-clip-${id})`} fill="none" stroke="#B7FFD2" strokeOpacity=".72">
          <ellipse className="syn-ai-orb__latitude" cx="32" cy="32" rx="18" ry="7" strokeWidth="1" />
          <ellipse className="syn-ai-orb__longitude" cx="32" cy="32" rx="8" ry="19" strokeWidth="1.15" />
          <path d="M13 32h38M17 22c9 5 21 5 30 0M17 42c9-5 21-5 30 0" strokeOpacity=".35" strokeWidth=".7" />
        </g>
        <circle cx="25" cy="23" r="3" fill="#E4FFF0" opacity=".75" />
        <circle cx="32" cy="32" r="2" fill="#E8FFF2" />
      </svg>
    </span>
  );
}
