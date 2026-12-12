"use client";

import React from "react";

interface LogoProps {
  variant?: "dark" | "light";
  showSubtitle?: boolean;
  size?: "sm" | "md" | "lg";
}

export function BestCashLogo({
  variant = "light",
  showSubtitle = true,
  size = "md",
}: LogoProps) {
  const iconSize = size === "sm" ? 32 : size === "lg" ? 46 : 38;
  const titleClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-2xl"
      : "text-xl";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id="bcGold" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5DE9E" />
            <stop offset="45%" stopColor="#B8923A" />
            <stop offset="100%" stopColor="#9C6F1A" />
          </linearGradient>
          <linearGradient id="bcNavy" x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E2126" />
            <stop offset="100%" stopColor="#0E1012" />
          </linearGradient>
        </defs>
        <path
          d="M24 3L42 10V23.5C42 34.4 34.2 42.6 24 45.5C13.8 42.6 6 34.4 6 23.5V10L24 3Z"
          fill="url(#bcNavy)"
          stroke="url(#bcGold)"
          strokeWidth="2.8"
        />
        <path
          d="M24 6.8L38.5 12.4V23.2C38.5 32.1 32.2 38.8 24 41.3C15.8 38.8 9.5 32.1 9.5 23.2V12.4L24 6.8Z"
          stroke="url(#bcGold)"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <text
          x="24"
          y="31.5"
          textAnchor="middle"
          fill="url(#bcGold)"
          fontSize="23"
          fontWeight="800"
          fontFamily="Georgia, serif"
        >
          B
        </text>
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display ${titleClass} font-bold tracking-[0.06em] ${
            variant === "light" ? "text-[#FFFFFF]" : "text-[#141619]"
          }`}
        >
          BEST<span className="text-[#B58D34]">CASH</span>
        </span>
        {showSubtitle && (
          <span
            className={`text-[9px] font-semibold tracking-[0.26em] mt-1 whitespace-nowrap ${
              size === "sm" ? "hidden sm:block" : ""
            } ${
              variant === "light" ? "text-[#E8D59E]/85" : "text-[#575C63]"
            }`}
          >
            MAISON BANCAIRE
          </span>
        )}
      </div>
    </div>
  );
}
