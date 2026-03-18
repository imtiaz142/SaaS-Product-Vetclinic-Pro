"use client"

import React, { useState, useEffect } from "react"
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Percent,
  Wallet,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AreaLineChart } from "@/components/charts/area-line-chart"
import { StackedBarChart } from "@/components/charts/stacked-bar-chart"
import { DonutChart } from "@/components/charts/donut-chart"
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart"
import { formatCurrency, formatPercent } from "@/lib/utils"

const API = "http://localhost:8787/api"

interface FinancialTabProps {
  startDate: string
  endDate: string
}

export function FinancialTab({ startDate, endDate }: FinancialTabProps) {
  const [summary, setSummary] = useState<any>(null)
  const [revenueTrend, setRevenueTrend] = useState<any[]>([])
  const [revenueByService, setRevenueByService] = useState<any[]>([])
  const [paymentMethods, setPaymentMethods] = useState<any[]>([])
  const [monthlyPnL, setMonthlyPnL] = useState<any[]>([])
  const [expenseTrend, setExpenseTrend] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = `?start_date=${startDate}&end_date=${endDate}`
    Promise.allSettled([
      fetch(`${API}/analytics/financial-summary${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/revenue-trend${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/revenue-by-service${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/payment-methods${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/monthly-pnl${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/expense-trend${params}`).then((r) => r.json()),
    ])
      .then(([sm, rt, rs, pm, pl, et]) => {
        if (sm.status === "fulfilled") setSummary(sm.value)
        if (rt.status === "fulfilled") setRevenueTrend(rt.value)
        if (rs.status === "fulfilled") setRevenueByService(rs.value)
        if (pm.status === "fulfilled") setPaymentMethods(pm.value)
        if (pl.status === "fulfilled") setMonthlyPnL(pl.value)
        if (et.status === "fulfilled") setExpenseTrend(et.value)
      })
      .finally(() => setLoading(false))
  }, [startDate, endDate])

  const kpiCards = [
    {
      title: "Total Revenue",
      value: summary ? formatCurrency(summary.total_revenue || 0) : "--",
      icon: DollarSign,
      color: "text-green-600",
    },
    {
      title: "Total Expenses",
      value: summary ? formatCurrency(summary.total_expenses || 0) : "--",
      icon: TrendingDown,
      color: "text-red-600",
    },
    {
      title: "Net Profit",
      value: summary ? formatCurrency(summary.net_profit || 0) : "--",
      icon: TrendingUp,
      color: "text-blue-600",
    },
    {
      title: "Outstanding",
      value: summary ? formatCurrency(summary.outstanding || 0) : "--",
      icon: CreditCard,
      color: "text-orange-600",
    },
    {
      title: "Profit Margin",
      value: summary ? formatPercent(summary.profit_margin || 0) : "--",
      icon: Percent,
      color: "text-purple-600",
    },
    {
      title: "Avg Invoice",
      value: summary ? formatCurrency(summary.avg_invoice || 0) : "--",
      icon: Wallet,
      color: "text-cyan-600",
    },
  ]

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold">{kpi.value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaLineChart
            data={revenueTrend}
            dataKey="revenue"
            xKey="date"
            loading={loading}
            height={300}
          />
        </CardContent>
      </Card>

      {/* Revenue by Service + Payment Methods */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Service Type</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={revenueByService}
              dataKey="revenue"
              nameKey="service"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={paymentMethods}
              dataKey="count"
              nameKey="method"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>
      </div>

      {/* Revenue vs Expenses */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue vs Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <GroupedBarChart
            data={expenseTrend}
            bars={[
              { dataKey: "revenue", name: "Revenue" },
              { dataKey: "expenses", name: "Expenses" },
            ]}
            xKey="month"
            loading={loading}
            height={300}
          />
        </CardContent>
      </Card>

      {/* Monthly P&L Table */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Profit & Loss</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : monthlyPnL.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No data available for the selected period
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Expenses</TableHead>
                  <TableHead className="text-right">Net Profit</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthlyPnL.map((row: any, i: number) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{row.month}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(row.revenue || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(row.expenses || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(row.net_profit || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatPercent(row.margin || 0)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
