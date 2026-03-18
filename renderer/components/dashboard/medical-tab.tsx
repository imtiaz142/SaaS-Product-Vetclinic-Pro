"use client"

import React, { useState, useEffect } from "react"
import {
  Stethoscope,
  Syringe,
  Activity,
  Heart,
  Bug,
  ClipboardList,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { AreaLineChart } from "@/components/charts/area-line-chart"
import { StackedBarChart } from "@/components/charts/stacked-bar-chart"
import { DonutChart } from "@/components/charts/donut-chart"
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart"

const API = "http://localhost:8787/api"

interface MedicalTabProps {
  startDate: string
  endDate: string
}

export function MedicalTab({ startDate, endDate }: MedicalTabProps) {
  const [summary, setSummary] = useState<any>(null)
  const [visitTrend, setVisitTrend] = useState<any[]>([])
  const [visitsByType, setVisitsByType] = useState<any[]>([])
  const [vaccinationStats, setVaccinationStats] = useState<any[]>([])
  const [commonDiagnoses, setCommonDiagnoses] = useState<any[]>([])
  const [dewormingStats, setDewormingStats] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = `?start_date=${startDate}&end_date=${endDate}`
    Promise.allSettled([
      fetch(`${API}/analytics/medical-summary${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/visit-trend${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/visits-by-type${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/vaccination-stats${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/common-diagnoses${params}`).then((r) => r.json()),
      fetch(`${API}/analytics/deworming-stats${params}`).then((r) => r.json()),
    ])
      .then(([sm, vt, vbt, vs, cd, ds]) => {
        if (sm.status === "fulfilled") setSummary(sm.value)
        if (vt.status === "fulfilled") setVisitTrend(vt.value)
        if (vbt.status === "fulfilled") setVisitsByType(vbt.value)
        if (vs.status === "fulfilled") setVaccinationStats(vs.value)
        if (cd.status === "fulfilled") setCommonDiagnoses(cd.value)
        if (ds.status === "fulfilled") setDewormingStats(ds.value)
      })
      .finally(() => setLoading(false))
  }, [startDate, endDate])

  const kpiCards = [
    {
      title: "Total Visits",
      value: summary?.total_visits ?? "--",
      icon: Stethoscope,
      color: "text-blue-600",
    },
    {
      title: "Vaccinations",
      value: summary?.total_vaccinations ?? "--",
      icon: Syringe,
      color: "text-green-600",
    },
    {
      title: "Surgeries",
      value: summary?.total_surgeries ?? "--",
      icon: Activity,
      color: "text-red-600",
    },
    {
      title: "Check-ups",
      value: summary?.total_checkups ?? "--",
      icon: Heart,
      color: "text-pink-600",
    },
    {
      title: "Dewormings",
      value: summary?.total_dewormings ?? "--",
      icon: Bug,
      color: "text-purple-600",
    },
    {
      title: "Prescriptions",
      value: summary?.total_prescriptions ?? "--",
      icon: ClipboardList,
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

      {/* Visit Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Visit Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaLineChart
            data={visitTrend}
            dataKey="visits"
            xKey="date"
            loading={loading}
            height={300}
            color="#2563eb"
          />
        </CardContent>
      </Card>

      {/* Visits by Type + Common Diagnoses */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Visits by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={visitsByType}
              dataKey="count"
              nameKey="type"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Common Diagnoses</CardTitle>
          </CardHeader>
          <CardContent>
            <HorizontalBarChart
              data={commonDiagnoses}
              dataKey="count"
              nameKey="diagnosis"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>
      </div>

      {/* Vaccination + Deworming Stats */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Vaccination by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <StackedBarChart
              data={vaccinationStats}
              bars={[
                { dataKey: "administered", name: "Administered" },
                { dataKey: "pending", name: "Pending" },
              ]}
              xKey="vaccine"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deworming Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart
              data={dewormingStats}
              dataKey="count"
              nameKey="product"
              loading={loading}
              height={280}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
