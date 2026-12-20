"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatCurrency, type Locale } from "@/lib/i18n";

interface BalanceChartProps {
  data: { date: string; balance: number }[];
  locale: Locale;
  currency?: string;
  height?: number;
}

export function BalanceChart({
  data,
  locale,
  currency = "EUR",
  height = 220,
}: BalanceChartProps) {
  const values = data.map((d) => d.balance);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max(1500, Math.round((max - min) * 0.25));
  const yMin = Math.max(0, Math.floor((min - pad) / 1000) * 1000);
  const yMax = Math.ceil((max + pad) / 1000) * 1000;

  return (
    <div style={{ width: "100%", height }} aria-label="Graphique d'évolution du solde">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="bestcashBalanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#111827" stopOpacity={0.12} />
              <stop offset="100%" stopColor="#111827" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#E5E7EB" />
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#6B7280", fontSize: 11.5, fontWeight: 500 }}
            dy={8}
          />
          <YAxis
            domain={[yMin, yMax]}
            axisLine={false}
            tickLine={false}
            width={62}
            tick={{ fill: "#6B7280", fontSize: 11.5 }}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k ${currency}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid #F58220",
              borderRadius: "4px",
              color: "#FFFFFF",
              fontSize: "12.5px",
            }}
            labelStyle={{ color: "#F59E0B", fontWeight: 700, marginBottom: "4px" }}
            formatter={(value) => [formatCurrency(Number(value), locale, currency), "Solde"]}
          />
          <Area
            type="monotone"
            dataKey="balance"
            stroke="#111827"
            strokeWidth={2}
            fill="url(#bestcashBalanceFill)"
            dot={{ r: 3, fill: "#FFFFFF", stroke: "#111827", strokeWidth: 2 }}
            activeDot={{ r: 5, fill: "#F58220", stroke: "#FFFFFF", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
