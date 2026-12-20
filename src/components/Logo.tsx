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
          className={`font-display ${titleClass} font-extrabold tracking-tight ${
            variant === "light" ? "text-white" : "text-[#0F172A]"
          }`}
        >
          BEST<span className={variant === "light" ? "text-[#60A5FA]" : "text-[#1D4ED8]"}>CASH</span>
        </span>
        {showSubtitle && (
          <span
            className={`text-[10px] font-medium tracking-[0.18em] mt-1 whitespace-nowrap ${
              size === "sm" ? "hidden sm:block" : ""
            } ${
              variant === "light" ? "text-slate-300" : "text-slate-500"
            }`}
          >
            BANQUE EN LIGNE
          </span>
        )}
      </div>
    </div>
  );
}
