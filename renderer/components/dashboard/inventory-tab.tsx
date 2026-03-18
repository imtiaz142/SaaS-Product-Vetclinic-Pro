"use client"

import React, { useState, useEffect } from "react"
import {
  Package,
  Pill,
  AlertTriangle,
  Clock,
  TrendingUp,
  ShoppingCart,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StackedBarChart } from "@/components/charts/stacked-bar-chart"
import { DonutChart } from "@/components/charts/donut-chart"
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart"
import { AreaLineChart } from "@/components/charts/area-line-chart"
import { formatCurrency, formatDate } from "@/lib/utils"

const API = "http://localhost:8787/api"

interface InventoryTabProps {
  startDate: string
  endDate: string
}

export function InventoryTab({ startDate, endDate }: InventoryTabProps) {
  const [summary, setSummary] = useState<any>(null)
  const [stockByCategory, setStockByCategory] = useState<any[]>([])
  const [lowStockItems, setLowStockItems] = useState<any[]>([])
  const [expiringItems, setExpiringItems] = useState<any[]>([])
  const [stockValueTrend, setStockValueTrend] = useState<any[]>([])
  const [topSelling, setTopSelling] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = `?start_date=${startDate}&end_date=${endDate}`
    Promise.allSettled([
      fetch(`${API}/analytics/inventory-summary${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/stock-by-category${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/low-stock-items`).then((r) => r.json()),
      fetch(`${API}/analytics/expiring-items`).then((r) => r.json()),
      fetch(`${API}/analytics/stock-value-trend${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/top-selling-products${params}`).then((r) => r.json()),
    ])
      .then(([sm, sc, ls, ei, sv, ts]) => {
        if (sm.status === "fulfilled") setSummary(sm.value)
        if (sc.status === "fulfilled") setStockByCategory(sc.value)
        if (ls.status === "fulfilled") setLowStockItems(ls.value)
        if (ei.status === "fulfilled") setExpiringItems(ei.value)
        if (sv.status === "fulfilled") setStockValueTrend(sv.value)
        if (ts.status === "fulfilled") setTopSelling(ts.value)
      })
      .finally(() => setLoading(false))
  }, [startDate, endDate])

  const kpiCards = [
    {
      title: "Total Medicines",
      value: summary?.total_medicines ?? "--",
      icon: Pill,
      color: "text-blue-600",
    },
    {
      title: "Total Products",
      value: summary?.total_products ?? "--",
      icon: Package,
      color: "text-green-600",
    },
    {
      title: "Low Stock",
      value: summary?.low_stock_count ?? "--",
      icon: AlertTriangle,
      color: "text-red-600",
    },
    {
      title: "Expiring Soon",
      value: summary?.expiring_soon ?? "--",
      icon: Clock,
      color: "text-yellow-600",
    },
    {
      title: "Stock Value",
      value: summary ? formatCurrency(summary.total_stock_value || 0) : "--",
      icon: TrendingUp,
      color: "text-purple-600",
    },
    {
      title: "Monthly Usage",
      value: summary ? formatCurrency(summary.monthly_usage || 0) : "--",
      icon: ShoppingCart,
      color: "text-orange-600",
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

      {/* Stock Value Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Stock Value Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaLineChart
            data={stockValueTrend}
            dataKey="value"
            xKey="date"
            loading={loading}
            height={300}
            color="#7c3aed"
          />
        </CardContent>
      </Card>

      {/* Stock by Category + Top Selling */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Stock by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={stockByCategory}
              dataKey="count"
              nameKey="category"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent>
            <HorizontalBarChart
              data={topSelling}
              dataKey="quantity_sold"
              nameKey="name"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            Low Stock Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : lowStockItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              All items are sufficiently stocked
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Current Stock</TableHead>
                  <TableHead className="text-right">Min Stock</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStockItems.map((item: any, i: number) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell className="text-right">{item.current_stock}</TableCell>
                    <TableCell className="text-right">{item.min_stock}</TableCell>
                    <TableCell>
                      <Badge variant={item.current_stock === 0 ? "destructive" : "secondary"}>
                        {item.current_stock === 0 ? "Out of Stock" : "Low Stock"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Expiring Items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-yellow-600" />
            Expiring Soon
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : expiringItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No items expiring soon
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiringItems.map((item: any, i: number) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.batch_number}</TableCell>
                    <TableCell>{formatDate(item.expiry_date)}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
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
