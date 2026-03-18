"use client"

import React, { useState } from "react"
import { getDateRange } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { OverviewTab } from "./overview-tab"
import { FinancialTab } from "./financial-tab"
import { MedicalTab } from "./medical-tab"
import { InventoryTab } from "./inventory-tab"

const presets = [
  { label: "7D", value: "7d" },
  { label: "30D", value: "30d" },
  { label: "3M", value: "3m" },
  { label: "12M", value: "12m" },
]

export function DashboardContent() {
  const [activePreset, setActivePreset] = useState("30d")
  const { start, end } = getDateRange(activePreset)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Overview of your veterinary clinic performance
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
          {presets.map((p) => (
            <Button
              key={p.value}
              variant={activePreset === p.value ? "default" : "ghost"}
              size="sm"
              onClick={() => setActivePreset(p.value)}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="medical">Medical</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab startDate={start} endDate={end} />
        </TabsContent>
        <TabsContent value="financial">
          <FinancialTab startDate={start} endDate={end} />
        </TabsContent>
        <TabsContent value="medical">
          <MedicalTab startDate={start} endDate={end} />
        </TabsContent>
        <TabsContent value="inventory">
          <InventoryTab startDate={start} endDate={end} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
