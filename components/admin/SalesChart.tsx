"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

interface SalesChartProps {
  data?: Array<{
    month: string;
    retail: number;
    bulk: number;
  }>;
}

const DEFAULT_DATA = [
  { month: "Jan", retail: 24000, bulk: 48000 },
  { month: "Feb", retail: 28000, bulk: 56000 },
  { month: "Mar", retail: 35000, bulk: 72000 },
  { month: "Apr", retail: 31000, bulk: 65000 },
  { month: "May", retail: 42000, bulk: 94000 },
  { month: "Jun", retail: 48000, bulk: 110000 },
];

export default function SalesChart({ data = DEFAULT_DATA }: SalesChartProps) {
  return (
    <div className="w-full h-64 pt-1">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          barGap={4}
        >
          <CartesianGrid strokeDasharray="3 3" opacity={0.5} vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="month"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
            dy={6}
          />
          <YAxis
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `৳${value / 1000}k`}
            dx={-4}
          />
          <Tooltip
            formatter={(value: any, name: any) => [
              `৳${Number(value).toLocaleString()}`,
              name,
            ]}
            contentStyle={{
              backgroundColor: "#0f172a",
              border: "none",
              borderRadius: "6px",
              boxShadow: "none",
              color: "#f8fafc",
              fontSize: "11px",
              padding: "6px 10px",
            }}
            cursor={{ fill: "rgba(99, 102, 241, 0.06)" }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ paddingBottom: "8px", fontSize: "11px" }}
          />
          <Bar
            dataKey="bulk"
            name="B2B Wholesale / Manufacturing"
            fill="#4f46e5"
            radius={[3, 3, 0, 0]}
          />
          <Bar
            dataKey="retail"
            name="Direct Retail Sales"
            fill="#0ea5e9"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
