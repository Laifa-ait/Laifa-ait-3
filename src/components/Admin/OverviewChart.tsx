import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface OverviewChartProps {
  data: unknown[];
}

export default function OverviewChart({ data }: OverviewChartProps) {
  return (
    <div className="w-full h-full min-h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={6}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E9E5" />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fontWeight: 600, fill: "#5F7073" }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fontWeight: 600, fill: "#5F7073" }}
          />
          <Tooltip
            cursor={{ fill: "#F7F8F6" }}
            contentStyle={{
              borderRadius: "10px",
              border: "1px solid #D4DFD9",
              backgroundColor: "#FFFFFF",
              boxShadow: "0 10px 25px -5px rgba(15, 27, 29, 0.12)",
              fontSize: "12px",
              fontWeight: 600,
              color: "#0F1B1D",
            }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: "12px", paddingTop: "12px", color: "#2E4144" }}
          />
          <Bar dataKey="sales" name="Ventes (DZD)" fill="#0D5C4B" radius={[6, 6, 0, 0]} maxBarSize={32} />
          <Bar dataKey="commission" name="Commissions (DZD)" fill="#E59A42" radius={[6, 6, 0, 0]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
