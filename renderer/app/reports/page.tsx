"use client"

import React, { useState, useEffect } from "react"
import { Download, FileText, BarChart3, Loader2 } from "lucide-react"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDate, getDateRange } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function ReportsPage() {
  const { toast } = useToast()
  const [startDate, setStartDate] = useState(() => getDateRange("30d").start)
  const [endDate, setEndDate] = useState(() => getDateRange("30d").end)
  const [revenueReport, setRevenueReport] = useState<any>(null)
  const [clientReport, setClientReport] = useState<any[]>([])
  const [inventoryReport, setInventoryReport] = useState<any[]>([])
  const [medicalReport, setMedicalReport] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState<string | null>(null)

  const fetchReports = () => {
    setLoading(true)
    const params = `?start_date=${startDate}&end_date=${endDate}`
    Promise.allSettled([
      fetch(`${API}/reports/revenue${params}`).then((r) => r.json()),
      fetch(`${API}/reports/clients${params}`).then((r) => r.json()),
      fetch(`${API}/reports/inventory${params}`).then((r) => r.json()),
      fetch(`${API}/reports/medical${params}`).then((r) => r.json()),
    ])
      .then(([rev, cl, inv, med]) => {
        if (rev.status === "fulfilled") setRevenueReport(rev.value)
        if (cl.status === "fulfilled")
          setClientReport(Array.isArray(cl.value) ? cl.value : cl.value.items || [])
        if (inv.status === "fulfilled")
          setInventoryReport(Array.isArray(inv.value) ? inv.value : inv.value.items || [])
        if (med.status === "fulfilled") setMedicalReport(med.value)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchReports()
  }, [startDate, endDate])

  const handleExport = async (type: string, format: "pdf" | "csv") => {
    setExporting(`${type}-${format}`)
    try {
      const params = `?start_date=${startDate}&end_date=${endDate}&format=${format}`
      const res = await fetch(`${API}/reports/${type}/export${params}`)
      if (!res.ok) throw new Error("Failed")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${type}-report.${format}`
      a.click()
      window.URL.revokeObjectURL(url)
      toast({ title: "Success", description: `${type} report exported as ${format.toUpperCase()}` })
    } catch {
      toast({
        title: "Error",
        description: "Failed to export report",
        variant: "destructive",
      })
    } finally {
      setExporting(null)
    }
  }

  const ExportButtons = ({ type }: { type: string }) => (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleExport(type, "pdf")}
        disabled={!!exporting}
      >
        {exporting === `${type}-pdf` ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-2 h-4 w-4" />
        )}
        PDF
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleExport(type, "csv")}
        disabled={!!exporting}
      >
        {exporting === `${type}-csv` ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-2 h-4 w-4" />
        )}
        CSV
      </Button>
    </div>
  )

  return (
    <Shell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Reports</h2>
            <p className="text-muted-foreground">
              Generate and export reports
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Label>From</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label>To</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-40"
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue="revenue">
          <TabsList>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="clients">Clients</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="medical">Medical</TabsTrigger>
          </TabsList>

          {/* Revenue Report */}
          <TabsContent value="revenue" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Revenue Report</CardTitle>
                  <ExportButtons type="revenue" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : !revenueReport ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No revenue data for the selected period
                  </p>
                ) : (
                  <div className="space-y-6">
                    {/* Summary */}
                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Total Revenue
                        </p>
                        <p className="text-2xl font-bold">
                          {formatCurrency(revenueReport.total_revenue || 0)}
                        </p>
                      </div>
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Total Invoices
                        </p>
                        <p className="text-2xl font-bold">
                          {revenueReport.total_invoices || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Avg Invoice
                        </p>
                        <p className="text-2xl font-bold">
                          {formatCurrency(revenueReport.avg_invoice || 0)}
                        </p>
                      </div>
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Outstanding
                        </p>
                        <p className="text-2xl font-bold">
                          {formatCurrency(revenueReport.outstanding || 0)}
                        </p>
                      </div>
                    </div>

                    {/* Breakdown Table */}
                    {revenueReport.breakdown && (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Period</TableHead>
                            <TableHead className="text-right">Revenue</TableHead>
                            <TableHead className="text-right">Invoices</TableHead>
                            <TableHead className="text-right">Collected</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {revenueReport.breakdown.map(
                            (row: any, i: number) => (
                              <TableRow key={i}>
                                <TableCell className="font-medium">
                                  {row.period || row.month}
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(row.revenue || 0)}
                                </TableCell>
                                <TableCell className="text-right">
                                  {row.invoice_count || 0}
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(row.collected || 0)}
                                </TableCell>
                              </TableRow>
                            )
                          )}
                        </TableBody>
                      </Table>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Client Report */}
          <TabsContent value="clients" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Client Report</CardTitle>
                  <ExportButtons type="clients" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : clientReport.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No client data for the selected period
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client</TableHead>
                        <TableHead>Pets</TableHead>
                        <TableHead>Visits</TableHead>
                        <TableHead className="text-right">
                          Total Spent
                        </TableHead>
                        <TableHead>Last Visit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clientReport.map((row: any, i: number) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">
                            {row.name ||
                              `${row.first_name || ""} ${row.last_name || ""}`}
                          </TableCell>
                          <TableCell>{row.pet_count || 0}</TableCell>
                          <TableCell>{row.visit_count || 0}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(row.total_spent || 0)}
                          </TableCell>
                          <TableCell>
                            {row.last_visit
                              ? formatDate(row.last_visit)
                              : "--"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Inventory Report */}
          <TabsContent value="inventory" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Inventory Report</CardTitle>
                  <ExportButtons type="inventory" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : inventoryReport.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No inventory data available
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Stock</TableHead>
                        <TableHead className="text-right">Value</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inventoryReport.map((row: any, i: number) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">
                            {row.name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {row.type || "medicine"}
                            </Badge>
                          </TableCell>
                          <TableCell>{row.category || "--"}</TableCell>
                          <TableCell className="text-right">
                            {row.current_stock ?? row.stock ?? 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(row.stock_value || 0)}
                          </TableCell>
                          <TableCell>
                            {(row.current_stock ?? row.stock ?? 0) === 0 ? (
                              <Badge variant="destructive">Out of Stock</Badge>
                            ) : (row.current_stock ?? row.stock ?? 0) <=
                              (row.min_stock ?? 10) ? (
                              <Badge variant="secondary">Low Stock</Badge>
                            ) : (
                              <Badge>OK</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Medical Report */}
          <TabsContent value="medical" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Medical Report</CardTitle>
                  <ExportButtons type="medical" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : !medicalReport ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No medical data for the selected period
                  </p>
                ) : (
                  <div className="space-y-6">
                    {/* Summary */}
                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Total Visits
                        </p>
                        <p className="text-2xl font-bold">
                          {medicalReport.total_visits || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Vaccinations
                        </p>
                        <p className="text-2xl font-bold">
                          {medicalReport.total_vaccinations || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Surgeries
                        </p>
                        <p className="text-2xl font-bold">
                          {medicalReport.total_surgeries || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border p-4">
                        <p className="text-sm text-muted-foreground">
                          Prescriptions
                        </p>
                        <p className="text-2xl font-bold">
                          {medicalReport.total_prescriptions || 0}
                        </p>
                      </div>
                    </div>

                    {/* Visit Breakdown */}
                    {medicalReport.visit_breakdown && (
                      <div>
                        <h4 className="mb-2 text-sm font-semibold">
                          Visits by Type
                        </h4>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Type</TableHead>
                              <TableHead className="text-right">
                                Count
                              </TableHead>
                              <TableHead className="text-right">
                                Percentage
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {medicalReport.visit_breakdown.map(
                              (row: any, i: number) => (
                                <TableRow key={i}>
                                  <TableCell className="font-medium">
                                    {row.type}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {row.count}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {row.percentage
                                      ? `${row.percentage.toFixed(1)}%`
                                      : "--"}
                                  </TableCell>
                                </TableRow>
                              )
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* Common Diagnoses */}
                    {medicalReport.common_diagnoses && (
                      <div>
                        <h4 className="mb-2 text-sm font-semibold">
                          Most Common Diagnoses
                        </h4>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Diagnosis</TableHead>
                              <TableHead className="text-right">
                                Count
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {medicalReport.common_diagnoses.map(
                              (row: any, i: number) => (
                                <TableRow key={i}>
                                  <TableCell className="font-medium">
                                    {row.diagnosis}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {row.count}
                                  </TableCell>
                                </TableRow>
                              )
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  )
}
