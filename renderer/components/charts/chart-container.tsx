"use client"

import React from "react"
import { ResponsiveContainer } from "recharts"
import { PackageOpen } from "lucide-react"
import { cn } from "@/lib/utils"

interface ChartContainerProps {
  title?: string
  loading?: boolean
  empty?: boolean
  emptyMessage?: string
  height?: number
  className?: string
  children: React.ReactNode
}

function ChartSkeleton({ height }: { height: number }) {
  return (
    <div
      className="animate-pulse rounded-md bg-muted"
      style={{ height: `${height}px` }}
    />
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
      <PackageOpen className="h-10 w-10" />
      <p className="text-sm">{message}</p>
    </div>
  )
}

export function ChartContainer({
  title,
  loading = false,
  empty = false,
  emptyMessage = "No data available",
  height = 300,
  className,
  children,
}: ChartContainerProps) {
  return (
    <div className={cn("w-full", className)}>
      {title && (
        <h3 className="mb-3 text-sm font-semibold text-foreground">{title}</h3>
      )}
      {loading ? (
        <ChartSkeleton height={height} />
      ) : empty ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          {children as React.ReactElement}
        </ResponsiveContainer>
      )}
    </div>
  )
}
