"use client"

import React from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts"
import { ChartContainer } from "./chart-container"
import { CHART_COLORS } from "./colors"

interface HorizontalBarChartProps {
  data: Record<string, unknown>[]
  dataKey: string
  nameKey: string
  color?: string
  height?: number
  title?: string
  loading?: boolean
  onClick?: (entry: Record<string, unknown>) => void
}

export function HorizontalBarChart({
  data,
  dataKey,
  nameKey,
  color = CHART_COLORS.primary,
  height = 300,
  title,
  loading = false,
  onClick,
}: HorizontalBarChartProps) {
  return (
    <ChartContainer
      title={title}
      height={height}
      loading={loading}
      empty={!data || data.length === 0}
    >
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 20, left: 80, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fontSize: 12 }}
          stroke="hsl(var(--muted-foreground))"
        />
        <YAxis
          type="category"
          dataKey={nameKey}
          tick={{ fontSize: 12 }}
          stroke="hsl(var(--muted-foreground))"
          width={70}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            fontSize: 12,
          }}
        />
        <Bar
          dataKey={dataKey}
          radius={[0, 4, 4, 0]}
          cursor={onClick ? "pointer" : undefined}
          onClick={(_data: Record<string, unknown>, index: number) => {
            if (onClick && data[index]) onClick(data[index])
          }}
          animationDuration={800}
        >
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={color} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
