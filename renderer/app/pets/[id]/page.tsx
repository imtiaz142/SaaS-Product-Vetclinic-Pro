"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  Edit,
  Trash2,
  Syringe,
  Bug,
  Stethoscope,
  Weight,
  PawPrint,
} from "lucide-react"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { PetForm } from "@/components/pets/pet-form"
import { VaccinationForm } from "@/components/medical/vaccination-form"
import { DewormingForm } from "@/components/medical/deworming-form"
import { AreaLineChart } from "@/components/charts/area-line-chart"
import { useToast } from "@/hooks/use-toast"
import { formatDate } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function PetDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const id = params.id as string

  const [pet, setPet] = useState<any>(null)
  const [vaccinations, setVaccinations] = useState<any[]>([])
  const [dewormings, setDewormings] = useState<any[]>([])
  const [visits, setVisits] = useState<any[]>([])
  const [weightHistory, setWeightHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [vaccFormOpen, setVaccFormOpen] = useState(false)
  const [dewormFormOpen, setDewormFormOpen] = useState(false)

  const fetchData = useCallback(() => {
    setLoading(true)
    Promise.allSettled([
      fetch(`${API}/pets/${id}`).then((r) => r.json()),
      fetch(`${API}/pets/${id}/vaccinations`).then((r) => r.json()),
      fetch(`${API}/pets/${id}/dewormings`).then((r) => r.json()),
      fetch(`${API}/pets/${id}/visits`).then((r) => r.json()),
      fetch(`${API}/pets/${id}/weight-history`).then((r) => r.json()),
    ])
      .then(([pt, vc, dw, vs, wh]) => {
        if (pt.status === "fulfilled") setPet(pt.value)
        if (vc.status === "fulfilled") setVaccinations(Array.isArray(vc.value) ? vc.value : vc.value.items || [])
        if (dw.status === "fulfilled") setDewormings(Array.isArray(dw.value) ? dw.value : dw.value.items || [])
        if (vs.status === "fulfilled") setVisits(Array.isArray(vs.value) ? vs.value : vs.value.items || [])
        if (wh.status === "fulfilled") setWeightHistory(Array.isArray(wh.value) ? wh.value : [])
      })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleDelete = async () => {
    try {
      const res = await fetch(`${API}/pets/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Pet deleted successfully" })
      router.push("/clients")
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete pet",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Shell>
    )
  }

  if (!pet) {
    return (
      <Shell>
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-lg font-medium text-muted-foreground">
            Pet not found
          </p>
          <Link href="/clients">
            <Button variant="outline" className="mt-4">
              Back to Clients
            </Button>
          </Link>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{pet.name}</h2>
            <p className="text-muted-foreground">
              {pet.species} {pet.breed ? `- ${pet.breed}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Pet</DialogTitle>
                </DialogHeader>
                <PetForm
                  mode="edit"
                  initialData={pet}
                  onSuccess={() => {
                    setEditOpen(false)
                    fetchData()
                  }}
                />
              </DialogContent>
            </Dialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Pet</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete {pet.name}? This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Pet Info Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <p className="text-sm text-muted-foreground">Species</p>
                <p className="font-medium">{pet.species}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Breed</p>
                <p className="font-medium">{pet.breed || "--"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gender</p>
                <p className="font-medium">{pet.gender || "--"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Date of Birth</p>
                <p className="font-medium">
                  {pet.date_of_birth ? formatDate(pet.date_of_birth) : "--"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Weight</p>
                <p className="font-medium">
                  {pet.weight ? `${pet.weight} kg` : "--"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Color</p>
                <p className="font-medium">{pet.color || "--"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Microchip</p>
                <p className="font-medium">{pet.microchip_number || "--"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Owner</p>
                {pet.client_id ? (
                  <Link
                    href={`/clients/${pet.client_id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {pet.client_name || "View Owner"}
                  </Link>
                ) : (
                  <p className="font-medium">--</p>
                )}
              </div>
            </div>
            {pet.notes && (
              <p className="mt-4 text-sm text-muted-foreground">{pet.notes}</p>
            )}
          </CardContent>
        </Card>

        {/* Weight Chart */}
        {weightHistory.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Weight className="h-5 w-5" />
                Weight History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AreaLineChart
                data={weightHistory}
                dataKey="weight"
                xKey="date"
                height={250}
                color="#16a34a"
              />
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="vaccinations">
          <TabsList>
            <TabsTrigger value="vaccinations">
              <Syringe className="mr-2 h-4 w-4" />
              Vaccinations ({vaccinations.length})
            </TabsTrigger>
            <TabsTrigger value="dewormings">
              <Bug className="mr-2 h-4 w-4" />
              Dewormings ({dewormings.length})
            </TabsTrigger>
            <TabsTrigger value="visits">
              <Stethoscope className="mr-2 h-4 w-4" />
              Visits ({visits.length})
            </TabsTrigger>
          </TabsList>

          {/* Vaccinations */}
          <TabsContent value="vaccinations" className="space-y-4">
            <div className="flex justify-end">
              <Dialog open={vaccFormOpen} onOpenChange={setVaccFormOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Syringe className="mr-2 h-4 w-4" />
                    Add Vaccination
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Record Vaccination</DialogTitle>
                  </DialogHeader>
                  <VaccinationForm
                    petId={id}
                    onSuccess={() => {
                      setVaccFormOpen(false)
                      fetchData()
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>

            {vaccinations.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Syringe className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No vaccinations recorded</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Vaccine</TableHead>
                        <TableHead>Date Administered</TableHead>
                        <TableHead>Next Due</TableHead>
                        <TableHead>Batch #</TableHead>
                        <TableHead>Vet</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vaccinations.map((v: any) => (
                        <TableRow key={v.id}>
                          <TableCell className="font-medium">
                            {v.vaccine_name}
                          </TableCell>
                          <TableCell>
                            {formatDate(v.date_administered || v.date)}
                          </TableCell>
                          <TableCell>
                            {v.next_due_date ? formatDate(v.next_due_date) : "--"}
                          </TableCell>
                          <TableCell>{v.batch_number || "--"}</TableCell>
                          <TableCell>{v.vet_name || "--"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Dewormings */}
          <TabsContent value="dewormings" className="space-y-4">
            <div className="flex justify-end">
              <Dialog open={dewormFormOpen} onOpenChange={setDewormFormOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Bug className="mr-2 h-4 w-4" />
                    Add Deworming
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Record Deworming</DialogTitle>
                  </DialogHeader>
                  <DewormingForm
                    petId={id}
                    onSuccess={() => {
                      setDewormFormOpen(false)
                      fetchData()
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>

            {dewormings.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Bug className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No dewormings recorded</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Next Due</TableHead>
                        <TableHead>Dosage</TableHead>
                        <TableHead>Vet</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dewormings.map((d: any) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-medium">
                            {d.product_name}
                          </TableCell>
                          <TableCell>
                            {formatDate(d.date_administered || d.date)}
                          </TableCell>
                          <TableCell>
                            {d.next_due_date ? formatDate(d.next_due_date) : "--"}
                          </TableCell>
                          <TableCell>{d.dosage || "--"}</TableCell>
                          <TableCell>{d.vet_name || "--"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Visits */}
          <TabsContent value="visits">
            {visits.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Stethoscope className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No visits recorded</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Diagnosis</TableHead>
                        <TableHead>Treatment</TableHead>
                        <TableHead>Vet</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visits.map((v: any) => (
                        <TableRow key={v.id}>
                          <TableCell>
                            {formatDate(v.visit_date || v.created_at)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {v.visit_type || "General"}
                            </Badge>
                          </TableCell>
                          <TableCell>{v.diagnosis || "--"}</TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {v.treatment || "--"}
                          </TableCell>
                          <TableCell>{v.vet_name || "--"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  )
}
