"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Plus,
  Search,
  Stethoscope,
  Syringe,
  ClipboardList,
} from "lucide-react"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { VisitForm } from "@/components/medical/visit-form"
import { PrescriptionForm } from "@/components/medical/prescription-form"
import { formatDate } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function MedicalPage() {
  const router = useRouter()
  const [visits, setVisits] = useState<any[]>([])
  const [vaccinations, setVaccinations] = useState<any[]>([])
  const [prescriptions, setPrescriptions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [visitType, setVisitType] = useState("all")
  const [visitDialogOpen, setVisitDialogOpen] = useState(false)
  const [prescriptionDialogOpen, setPrescriptionDialogOpen] = useState(false)

  const fetchData = () => {
    setLoading(true)
    const searchParam = search ? `&search=${encodeURIComponent(search)}` : ""
    const typeParam = visitType !== "all" ? `&visit_type=${visitType}` : ""
    Promise.allSettled([
      fetch(`${API}/visits?limit=50${searchParam}${typeParam}`).then((r) => r.json()),
      fetch(`${API}/vaccinations?limit=50${searchParam}`).then((r) => r.json()),
      fetch(`${API}/prescriptions?limit=50${searchParam}`).then((r) => r.json()),
    ])
      .then(([v, vc, p]) => {
        if (v.status === "fulfilled") setVisits(Array.isArray(v.value) ? v.value : v.value.items || [])
        if (vc.status === "fulfilled") setVaccinations(Array.isArray(vc.value) ? vc.value : vc.value.items || [])
        if (p.status === "fulfilled") setPrescriptions(Array.isArray(p.value) ? p.value : p.value.items || [])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
  }, [search, visitType])

  return (
    <Shell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Medical Records</h2>
            <p className="text-muted-foreground">
              Manage visits, vaccinations, and prescriptions
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Visit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Record New Visit</DialogTitle>
                </DialogHeader>
                <VisitForm
                  onSuccess={() => {
                    setVisitDialogOpen(false)
                    fetchData()
                  }}
                />
              </DialogContent>
            </Dialog>

            <Dialog
              open={prescriptionDialogOpen}
              onOpenChange={setPrescriptionDialogOpen}
            >
              <DialogTrigger asChild>
                <Button variant="outline">
                  <ClipboardList className="mr-2 h-4 w-4" />
                  New Prescription
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Create Prescription</DialogTitle>
                </DialogHeader>
                <PrescriptionForm
                  onSuccess={() => {
                    setPrescriptionDialogOpen(false)
                    fetchData()
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by pet name, client, or diagnosis..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={visitType} onValueChange={setVisitType}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Visit type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="checkup">Check-up</SelectItem>
              <SelectItem value="vaccination">Vaccination</SelectItem>
              <SelectItem value="surgery">Surgery</SelectItem>
              <SelectItem value="emergency">Emergency</SelectItem>
              <SelectItem value="follow_up">Follow-up</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Tabs defaultValue="visits">
          <TabsList>
            <TabsTrigger value="visits">
              <Stethoscope className="mr-2 h-4 w-4" />
              Visits ({visits.length})
            </TabsTrigger>
            <TabsTrigger value="vaccinations">
              <Syringe className="mr-2 h-4 w-4" />
              Vaccinations ({vaccinations.length})
            </TabsTrigger>
            <TabsTrigger value="prescriptions">
              <ClipboardList className="mr-2 h-4 w-4" />
              Prescriptions ({prescriptions.length})
            </TabsTrigger>
          </TabsList>

          {/* Visits Tab */}
          <TabsContent value="visits">
            <Card>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : visits.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Stethoscope className="mb-4 h-12 w-12" />
                    <p className="text-lg font-medium">No visits found</p>
                    <p className="text-sm">Record your first visit to get started</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Pet</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Diagnosis</TableHead>
                        <TableHead>Vet</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visits.map((visit: any) => (
                        <TableRow key={visit.id}>
                          <TableCell>
                            {formatDate(visit.visit_date || visit.created_at)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {visit.pet_name || "--"}
                          </TableCell>
                          <TableCell>{visit.client_name || "--"}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {visit.visit_type || "General"}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {visit.diagnosis || "--"}
                          </TableCell>
                          <TableCell>{visit.vet_name || "--"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Vaccinations Tab */}
          <TabsContent value="vaccinations">
            <Card>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : vaccinations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Syringe className="mb-4 h-12 w-12" />
                    <p className="text-lg font-medium">No vaccinations found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Pet</TableHead>
                        <TableHead>Vaccine</TableHead>
                        <TableHead>Next Due</TableHead>
                        <TableHead>Batch #</TableHead>
                        <TableHead>Vet</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vaccinations.map((v: any) => (
                        <TableRow key={v.id}>
                          <TableCell>
                            {formatDate(v.date_given || v.date_administered || v.date)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {v.pet_name || "--"}
                          </TableCell>
                          <TableCell>{v.vaccine_name}</TableCell>
                          <TableCell>
                            {v.next_due_date ? (
                              <Badge
                                variant={
                                  new Date(v.next_due_date) < new Date()
                                    ? "destructive"
                                    : "secondary"
                                }
                              >
                                {formatDate(v.next_due_date)}
                              </Badge>
                            ) : (
                              "--"
                            )}
                          </TableCell>
                          <TableCell>{v.batch_number || "--"}</TableCell>
                          <TableCell>{v.vet_name || "--"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Prescriptions Tab */}
          <TabsContent value="prescriptions">
            <Card>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : prescriptions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <ClipboardList className="mb-4 h-12 w-12" />
                    <p className="text-lg font-medium">No prescriptions found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Pet</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Medicines</TableHead>
                        <TableHead>Vet</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {prescriptions.map((p: any) => (
                        <TableRow key={p.id}>
                          <TableCell>
                            {formatDate(p.prescription_date || p.date || p.created_at)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {p.pet_name || "--"}
                          </TableCell>
                          <TableCell>{p.client_name || "--"}</TableCell>
                          <TableCell>
                            {p.items?.length || p.medicine_count || 0} item(s)
                          </TableCell>
                          <TableCell>{p.vet_name || "--"}</TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {p.notes || "--"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  )
}
