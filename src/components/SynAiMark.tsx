"use client";

import { useId } from "react";

type SynAiMarkProps = { size?: "hero" | "compact" };

export default function SynAiMark({ size = "compact" }: SynAiMarkProps) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={`syn-ai-mark syn-ai-mark--${size}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <defs>
          <linearGradient id={`syn-ai-mark-fill-${id}`} x1="10%" y1="0%" x2="90%" y2="100%">
            <stop offset="0" stopColor="#A7FFD0" />
            <stop offset=".52" stopColor="#00F477" />
            <stop offset="1" stopColor="#079A55" />
          </linearGradient>
          <filter id={`syn-ai-mark-glow-${id}`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        <circle className="syn-ai-mark__halo" cx="32" cy="32" r="25" />
        <circle className="syn-ai-mark__glow" cx="32" cy="32" r="15" filter={`url(#syn-ai-mark-glow-${id})`} />
        <path className="syn-ai-mark__shell" d="M32 5 55 18.5v27L32 59 9 45.5v-27L32 5Z" />
        <path className="syn-ai-mark__signal" d="M40.5 21H29.2a7.2 7.2 0 0 0 0 14.4h5.6a7.2 7.2 0 0 1 0 14.4H23.5" />
        <path className="syn-ai-mark__spark" d="M45 13v7M41.5 16.5h7M15 43v5M12.5 45.5h5" />
        <circle className="syn-ai-mark__node" cx="45" cy="43" r="2.2" />
      </svg>
    </span>
  );
}
