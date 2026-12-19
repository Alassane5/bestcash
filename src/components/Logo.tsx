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
  const titleClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-2xl"
      : "text-xl";

  return (
    <div className="inline-flex items-center select-none">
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
