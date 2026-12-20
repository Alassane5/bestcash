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
  const iconSize = size === "sm" ? 32 : size === "lg" ? 44 : 38;
  const titleClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-2xl"
      : "text-xl";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/bestcash-logo.png"
        alt="Logo BestCash"
        width={iconSize}
        height={iconSize}
        className="rounded-full object-contain shrink-0"
      />
      <div className="flex flex-col leading-none">
        <span
          className={`font-display ${titleClass} font-black tracking-tight ${
            variant === "light" ? "text-white" : "text-[#111827]"
          }`}
        >
          BEST<span className={variant === "light" ? "text-[#F59E0B]" : "text-[#F58220]"}>CASH</span>
        </span>
        {showSubtitle && (
          <span
            className={`text-[9.5px] font-semibold tracking-[0.16em] mt-1 whitespace-nowrap ${
              size === "sm" ? "hidden sm:block" : ""
            } ${
              variant === "light" ? "text-white/80" : "text-[#6B7280]"
            }`}
          >
            CARTES VISA PRÉPAYÉES
          </span>
        )}
      </div>
    </div>
  );
}
