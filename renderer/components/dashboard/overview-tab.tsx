"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import {
  DollarSign,
  FileText,
  Users,
  PawPrint,
  AlertTriangle,
  Clock,
  Plus,
  UserPlus,
  Receipt,
  Stethoscope,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { AreaLineChart } from "@/components/charts/area-line-chart"
import { DonutChart } from "@/components/charts/donut-chart"
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart"
import { formatCurrency, formatDate } from "@/lib/utils"

const API = "http://localhost:8787/api"

interface OverviewTabProps {
  startDate: string
  endDate: string
}

export function OverviewTab({ startDate, endDate }: OverviewTabProps) {
  const [overview, setOverview] = useState<any>(null)
  const [revenueTrend, setRevenueTrend] = useState<any[]>([])
  const [speciesData, setSpeciesData] = useState<any[]>([])
  const [topClients, setTopClients] = useState<any[]>([])
  const [recentActivity, setRecentActivity] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = `?start_date=${startDate}&end_date=${endDate}`
    Promise.allSettled([
      fetch(`${API}/analytics/overview${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/revenue-trend${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/species-distribution${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/top-clients?limit=5&start_date=${startDate}&end_date=${endDate}`).then((r) => r.json()),
      fetch(`${API}/visits?limit=10`).then((r) => r.json()),
    ])
      .then(([ov, rt, sd, tc, ra]) => {
        if (ov.status === "fulfilled" && Array.isArray(ov.value)) {
          // Convert array of {metric, value, percent_change} into a lookup object
          const kpis: Record<string, any> = {}
          for (const item of ov.value) {
            kpis[item.metric] = { value: item.value, change: item.percent_change }
          }
          setOverview(kpis)
        }
        if (rt.status === "fulfilled" && Array.isArray(rt.value)) setRevenueTrend(rt.value)
        if (sd.status === "fulfilled" && Array.isArray(sd.value)) setSpeciesData(sd.value)
        if (tc.status === "fulfilled" && Array.isArray(tc.value)) setTopClients(tc.value)
        if (ra.status === "fulfilled") {
          const visits = Array.isArray(ra.value) ? ra.value : []
          setRecentActivity(
            visits.map((v: any) => ({
              description: `Visit: ${v.pet_name || "Pet"} — ${v.chief_complaint || v.diagnosis || "Checkup"}`,
              date: v.visit_date,
              type: "visit",
            }))
          )
        }
      })
      .finally(() => setLoading(false))
  }, [startDate, endDate])

  const kpi = (metric: string) => overview?.[metric] ?? { value: 0, change: 0 }

  const kpiCards = [
    {
      title: "Total Revenue",
      value: overview ? formatCurrency(kpi("total_revenue").value) : "--",
      change: kpi("total_revenue").change,
      icon: DollarSign,
      color: "text-green-600",
    },
    {
      title: "Total Invoices",
      value: overview ? kpi("total_invoices").value : "--",
      change: kpi("total_invoices").change,
      icon: FileText,
      color: "text-blue-600",
    },
    {
      title: "New Clients",
      value: overview ? kpi("new_clients").value : "--",
      change: kpi("new_clients").change,
      icon: Users,
      color: "text-purple-600",
    },
    {
      title: "Active Pets",
      value: overview ? kpi("active_pets").value : "--",
      change: kpi("active_pets").change,
      icon: PawPrint,
      color: "text-orange-600",
    },
    {
      title: "Low Stock Items",
      value: overview ? kpi("low_stock_count").value : "--",
      change: 0,
      icon: AlertTriangle,
      color: "text-red-600",
    },
    {
      title: "Expiring Soon",
      value: overview ? kpi("expiring_soon_count").value : "--",
      change: 0,
      icon: Clock,
      color: "text-yellow-600",
    },
  ]

  const [invoiceStatusData, setInvoiceStatusData] = useState<any[]>([])

  useEffect(() => {
    fetch(`${API}/invoices?limit=1000&start_date=${startDate}&end_date=${endDate}`)
      .then((r) => r.json())
      .then((invoices: any[]) => {
        if (!Array.isArray(invoices)) return
        const counts: Record<string, number> = { paid: 0, partially_paid: 0, unpaid: 0 }
        for (const inv of invoices) {
          const s = inv.status || "unpaid"
          counts[s] = (counts[s] || 0) + 1
        }
        setInvoiceStatusData(
          Object.entries(counts)
            .filter(([, v]) => v > 0)
            .map(([name, value]) => ({ name: name.replace("_", " "), value }))
        )
      })
      .catch(() => {})
  }, [startDate, endDate])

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

      {/* Revenue Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaLineChart
            data={revenueTrend}
            dataKey="total_revenue"
            xKey="date"
            loading={loading}
            height={300}
          />
        </CardContent>
      </Card>

      {/* Donut Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Invoice Status</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={invoiceStatusData}
              dataKey="value"
              nameKey="name"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Species Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={speciesData}
              dataKey="count"
              nameKey="species"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>
      </div>

      {/* Top Clients */}
      <Card>
        <CardHeader>
          <CardTitle>Top 5 Clients by Revenue</CardTitle>
        </CardHeader>
        <CardContent>
          <HorizontalBarChart
            data={topClients}
            dataKey="total_revenue"
            nameKey="name"
            loading={loading}
            height={250}
          />
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Link href="/clients/new">
              <Button variant="outline">
                <UserPlus className="mr-2 h-4 w-4" />
                New Client
              </Button>
            </Link>
            <Link href="/invoices/new">
              <Button variant="outline">
                <Receipt className="mr-2 h-4 w-4" />
                New Invoice
              </Button>
            </Link>
            <Link href="/medical">
              <Button variant="outline">
                <Stethoscope className="mr-2 h-4 w-4" />
                Record Visit
              </Button>
            </Link>
            <Link href="/medicines">
              <Button variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add Medicine
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : recentActivity.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No recent activity to display
            </p>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((activity: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(activity.created_at || activity.date)}
                    </p>
                  </div>
                  {activity.type && (
                    <Badge variant="secondary">{activity.type}</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
