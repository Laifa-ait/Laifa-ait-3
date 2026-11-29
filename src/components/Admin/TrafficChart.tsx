import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";

interface TrafficChartProps {
  data: unknown[];
  t: (key: string) => string;
}

export default function TrafficChart({ data, t }: TrafficChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="olmartColorViews" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0D5C4B" stopOpacity={0.22} />
            <stop offset="95%" stopColor="#0D5C4B" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="olmartColorCarts" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#E59A42" stopOpacity={0.24} />
            <stop offset="95%" stopColor="#E59A42" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#E3E9E5" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="time"
          stroke="#5F7073"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dy={8}
        />
        <YAxis
          stroke="#5F7073"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dx={-4}
        />
        <RechartsTooltip
          contentStyle={{
            borderRadius: "10px",
            border: "1px solid #D4DFD9",
            backgroundColor: "#FFFFFF",
            boxShadow: "0 10px 25px -5px rgba(15, 27, 29, 0.12)",
            padding: "10px 12px",
            fontSize: "12px",
          }}
          labelStyle={{ fontWeight: 700, marginBottom: "6px", color: "#0F1B1D", fontSize: "12px" }}
        />
        <Area
          type="monotone"
          dataKey="views"
          name={t("Vues Produits")}
          stroke="#0D5C4B"
          strokeWidth={2.25}
          fillOpacity={1}
          fill="url(#olmartColorViews)"
        />
        <Area
          type="monotone"
          dataKey="carts"
          name={t("Ajouts au Panier")}
          stroke="#E59A42"
          strokeWidth={2.25}
          fillOpacity={1}
          fill="url(#olmartColorCarts)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
