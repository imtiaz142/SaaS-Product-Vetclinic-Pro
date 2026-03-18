"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  Edit,
  Trash2,
  PawPrint,
  Receipt,
  Stethoscope,
  Plus,
  Mail,
  Phone,
  MapPin,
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
import { ClientForm } from "@/components/clients/client-form"
import { PetForm } from "@/components/pets/pet-form"
import { useToast } from "@/hooks/use-toast"
import { formatDate, formatCurrency } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function ClientDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const id = params.id as string

  const [client, setClient] = useState<any>(null)
  const [pets, setPets] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [visits, setVisits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [petFormOpen, setPetFormOpen] = useState(false)

  const fetchData = useCallback(() => {
    setLoading(true)
    Promise.allSettled([
      fetch(`${API}/clients/${id}`).then((r) => r.json()),
      fetch(`${API}/clients/${id}/pets`).then((r) => r.json()),
      fetch(`${API}/clients/${id}/invoices`).then((r) => r.json()),
      fetch(`${API}/clients/${id}/visits`).then((r) => r.json()),
    ])
      .then(([cl, pt, inv, vis]) => {
        if (cl.status === "fulfilled") setClient(cl.value)
        if (pt.status === "fulfilled") setPets(Array.isArray(pt.value) ? pt.value : pt.value.items || [])
        if (inv.status === "fulfilled") setInvoices(Array.isArray(inv.value) ? inv.value : inv.value.items || [])
        if (vis.status === "fulfilled") setVisits(Array.isArray(vis.value) ? vis.value : vis.value.items || [])
      })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleDelete = async () => {
    try {
      const res = await fetch(`${API}/clients/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete")
      toast({ title: "Success", description: "Client deleted successfully" })
      router.push("/clients")
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete client",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Shell>
    )
  }

  if (!client) {
    return (
      <Shell>
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-lg font-medium text-muted-foreground">
            Client not found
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
            <h2 className="text-2xl font-bold tracking-tight">
              {client.first_name} {client.last_name}
            </h2>
            <p className="text-muted-foreground">Client Profile</p>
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
                  <DialogTitle>Edit Client</DialogTitle>
                </DialogHeader>
                <ClientForm
                  mode="edit"
                  initialData={client}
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
                  <AlertDialogTitle>Delete Client</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete {client.first_name}{" "}
                    {client.last_name}? This action cannot be undone and will
                    remove all associated data.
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

        {/* Client Info Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{client.email || "No email"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{client.phone || "No phone"}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  {client.address
                    ? `${client.address}${client.city ? `, ${client.city}` : ""}`
                    : "No address"}
                </span>
              </div>
            </div>
            {client.notes && (
              <p className="mt-4 text-sm text-muted-foreground">
                {client.notes}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="pets">
          <TabsList>
            <TabsTrigger value="pets">
              <PawPrint className="mr-2 h-4 w-4" />
              Pets ({pets.length})
            </TabsTrigger>
            <TabsTrigger value="invoices">
              <Receipt className="mr-2 h-4 w-4" />
              Invoices ({invoices.length})
            </TabsTrigger>
            <TabsTrigger value="visits">
              <Stethoscope className="mr-2 h-4 w-4" />
              Visits ({visits.length})
            </TabsTrigger>
          </TabsList>

          {/* Pets Tab */}
          <TabsContent value="pets" className="space-y-4">
            <div className="flex justify-end">
              <Dialog open={petFormOpen} onOpenChange={setPetFormOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Pet
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add New Pet</DialogTitle>
                  </DialogHeader>
                  <PetForm
                    mode="create"
                    clientId={id}
                    onSuccess={() => {
                      setPetFormOpen(false)
                      fetchData()
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>

            {pets.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <PawPrint className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No pets registered</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pets.map((pet: any) => (
                  <Link key={pet.id} href={`/pets/${pet.id}`}>
                    <Card className="cursor-pointer transition-shadow hover:shadow-md">
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center justify-between text-base">
                          {pet.name}
                          <Badge variant="secondary">{pet.species}</Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-1 text-sm text-muted-foreground">
                          {pet.breed && <p>Breed: {pet.breed}</p>}
                          {pet.gender && <p>Gender: {pet.gender}</p>}
                          {pet.date_of_birth && (
                            <p>DOB: {formatDate(pet.date_of_birth)}</p>
                          )}
                          {pet.weight && <p>Weight: {pet.weight} kg</p>}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices">
            {invoices.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Receipt className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No invoices yet</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.map((inv: any) => (
                        <TableRow
                          key={inv.id}
                          className="cursor-pointer"
                          onClick={() => router.push(`/invoices/${inv.id}`)}
                        >
                          <TableCell className="font-medium">
                            {inv.invoice_number || `INV-${inv.id}`}
                          </TableCell>
                          <TableCell>
                            {formatDate(inv.created_at || inv.date)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                inv.status === "paid"
                                  ? "default"
                                  : inv.status === "overdue"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {inv.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(inv.total || 0)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Visits Tab */}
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
                        <TableHead>Pet</TableHead>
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
                          <TableCell>{visit.pet_name || "--"}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {visit.visit_type || visit.type || "General"}
                            </Badge>
                          </TableCell>
                          <TableCell>{visit.diagnosis || "--"}</TableCell>
                          <TableCell>{visit.vet_name || "--"}</TableCell>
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
