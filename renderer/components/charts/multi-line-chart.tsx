"use client"

import React, { useState, useCallback } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts"
import { ChartContainer } from "./chart-container"
import { SERIES_COLORS } from "./colors"

interface LineConfig {
  dataKey: string
  color?: string
  name: string
}

interface MultiLineChartProps {
  data: Record<string, unknown>[]
  lines: LineConfig[]
  xKey: string
  height?: number
  title?: string
  loading?: boolean
}

export function MultiLineChart({
  data,
  lines,
  xKey,
  height = 300,
  title,
  loading = false,
}: MultiLineChartProps) {
  const [hiddenLines, setHiddenLines] = useState<Set<string>>(new Set())

  const handleLegendClick = useCallback(
    (entry: { dataKey?: string }) => {
      if (!entry.dataKey) return
      setHiddenLines((prev) => {
        const next = new Set(prev)
        if (next.has(entry.dataKey!)) {
          next.delete(entry.dataKey!)
        } else {
          next.add(entry.dataKey!)
        }
        return next
      })
    },
    []
  )

  return (
    <ChartContainer
      title={title}
      height={height}
      loading={loading}
      empty={!data || data.length === 0}
    >
      <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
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
        <Legend
          onClick={handleLegendClick}
          wrapperStyle={{ cursor: "pointer", fontSize: 12 }}
        />
        {lines.map((line, i) => (
          <Line
            key={line.dataKey}
            type="monotone"
            dataKey={line.dataKey}
            name={line.name}
            stroke={line.color || SERIES_COLORS[i % SERIES_COLORS.length]}
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
            hide={hiddenLines.has(line.dataKey)}
            animationDuration={800}
          />
        ))}
      </LineChart>
    </ChartContainer>
  )
}
