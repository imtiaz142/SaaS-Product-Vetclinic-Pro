"use client"

import React from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts"
import { ChartContainer } from "./chart-container"
import { SERIES_COLORS } from "./colors"

interface BarConfig {
  dataKey: string
  color?: string
  name: string
}

interface GroupedBarChartProps {
  data: Record<string, unknown>[]
  bars: BarConfig[]
  xKey: string
  height?: number
  title?: string
  loading?: boolean
}

export function GroupedBarChart({
  data,
  bars,
  xKey,
  height = 300,
  title,
  loading = false,
}: GroupedBarChartProps) {
  return (
    <ChartContainer
      title={title}
      height={height}
      loading={loading}
      empty={!data || data.length === 0}
    >
      <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 12 }}
          stroke="hsl(var(--muted-foreground))"
        />
        <YAxis
          tick={{ fontSize: 12 }}
          stroke="hsl(var(--muted-foreground))"
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {bars.map((bar, i) => (
          <Bar
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name}
            fill={bar.color || SERIES_COLORS[i % SERIES_COLORS.length]}
            radius={[4, 4, 0, 0]}
            animationDuration={800}
          />
        ))}
      </BarChart>
    </ChartContainer>
  )
}
