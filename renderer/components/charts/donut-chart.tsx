"use client"

import React from "react"
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts"
import { ChartContainer } from "./chart-container"
import { SERIES_COLORS } from "./colors"

interface DonutChartProps {
  data: Record<string, unknown>[]
  dataKey: string
  nameKey: string
  colors?: string[]
  height?: number
  title?: string
  loading?: boolean
}

interface LabelProps {
  cx: number
  cy: number
  midAngle: number
  innerRadius: number
  outerRadius: number
  percent: number
}

const RADIAN = Math.PI / 180

function renderCustomLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}: LabelProps) {
  if (percent < 0.05) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={600}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

export function DonutChart({
  data,
  dataKey,
  nameKey,
  colors = SERIES_COLORS,
  height = 300,
  title,
  loading = false,
}: DonutChartProps) {
  return (
    <ChartContainer
      title={title}
      height={height}
      loading={loading}
      empty={!data || data.length === 0}
    >
      <PieChart>
        <Pie
          data={data}
          dataKey={dataKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          innerRadius="55%"
          outerRadius="80%"
          paddingAngle={2}
          label={renderCustomLabel}
          labelLine={false}
          animationDuration={800}
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={colors[index % colors.length]}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            fontSize: 12,
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: 12 }}
          iconType="circle"
          iconSize={8}
        />
      </PieChart>
    </ChartContainer>
  )
}
