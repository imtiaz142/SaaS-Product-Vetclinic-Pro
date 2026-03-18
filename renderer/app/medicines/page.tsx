"use client"

import React, { useState, useEffect } from "react"
import {
  Plus,
  Search,
  Pill,
  Package,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash2,
  MoreHorizontal,
} from "lucide-react"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MedicineForm } from "@/components/medicines/medicine-form"
import { BatchForm } from "@/components/medicines/batch-form"
import { StockAdjustForm } from "@/components/medicines/stock-adjust-form"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDate } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function MedicinesPage() {
  const { toast } = useToast()
  const [medicines, setMedicines] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editData, setEditData] = useState<any>(null)
  const [batchFormOpen, setBatchFormOpen] = useState(false)
  const [batchMedicineId, setBatchMedicineId] = useState("")
  const [stockFormOpen, setStockFormOpen] = useState(false)
  const [stockMedicine, setStockMedicine] = useState<any>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailMedicine, setDetailMedicine] = useState<any>(null)
  const [batches, setBatches] = useState<any[]>([])
  const limit = 20

  const fetchMedicines = () => {
    setLoading(true)
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    })
    if (search) params.set("search", search)
    if (category !== "all") params.set("category", category)

    fetch(`${API}/medicines?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setMedicines(data.items || data)
        setTotalPages(data.total_pages || Math.ceil((data.total || 0) / limit) || 1)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchMedicines()
  }, [page, search, category])

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`${API}/medicines/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Medicine deleted successfully" })
      fetchMedicines()
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete medicine",
        variant: "destructive",
      })
    }
  }

  const viewDetail = async (medicine: any) => {
    setDetailMedicine(medicine)
    setDetailOpen(true)
    try {
      const res = await fetch(`${API}/medicines/${medicine.id}/batches`)
      const data = await res.json()
      setBatches(Array.isArray(data) ? data : data.items || [])
    } catch {
      setBatches([])
    }
  }

  const getStockBadge = (medicine: any) => {
    const stock = medicine.current_stock ?? medicine.stock ?? 0
    const minStock = medicine.min_stock ?? medicine.minimum_stock ?? 10
    if (stock === 0) return <Badge variant="destructive">Out of Stock</Badge>
    if (stock <= minStock) return <Badge variant="secondary">Low Stock</Badge>
    return <Badge>In Stock</Badge>
  }

  return (
    <Shell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Medicines</h2>
            <p className="text-muted-foreground">
              Manage medicine inventory and batches
            </p>
          </div>
          <Dialog
            open={formOpen}
            onOpenChange={(open) => {
              setFormOpen(open)
              if (!open) setEditData(null)
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Medicine
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editData ? "Edit Medicine" : "Add Medicine"}
                </DialogTitle>
              </DialogHeader>
              <MedicineForm
                initialData={editData}
                mode={editData ? "edit" : "create"}
                onSuccess={() => {
                  setFormOpen(false)
                  setEditData(null)
                  fetchMedicines()
                }}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Search & Filters */}
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search medicines..."
              className="pl-8"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <Select
            value={category}
            onValueChange={(v) => {
              setCategory(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="antibiotic">Antibiotic</SelectItem>
              <SelectItem value="vaccine">Vaccine</SelectItem>
              <SelectItem value="painkiller">Painkiller</SelectItem>
              <SelectItem value="anti-inflammatory">Anti-inflammatory</SelectItem>
              <SelectItem value="antiparasitic">Antiparasitic</SelectItem>
              <SelectItem value="supplement">Supplement</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="pt-6">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : medicines.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Pill className="mb-4 h-12 w-12" />
                <p className="text-lg font-medium">No medicines found</p>
                <p className="text-sm">Add your first medicine to get started</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Stock</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {medicines.map((med: any) => (
                      <TableRow
                        key={med.id}
                        className="cursor-pointer"
                        onClick={() => viewDetail(med)}
                      >
                        <TableCell className="font-medium">{med.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {med.category || "--"}
                          </Badge>
                        </TableCell>
                        <TableCell>{med.unit || "--"}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(med.price || med.unit_price || 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          {med.current_stock ?? med.stock ?? 0}
                        </TableCell>
                        <TableCell>{getStockBadge(med)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              asChild
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditData(med)
                                  setFormOpen(true)
                                }}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setBatchMedicineId(String(med.id))
                                  setBatchFormOpen(true)
                                }}
                              >
                                <Package className="mr-2 h-4 w-4" />
                                Add Batch
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setStockMedicine(med)
                                  setStockFormOpen(true)
                                }}
                              >
                                <Plus className="mr-2 h-4 w-4" />
                                Adjust Stock
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDelete(med.id)
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="flex items-center justify-between pt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Detail Dialog */}
        <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{detailMedicine?.name}</DialogTitle>
            </DialogHeader>
            {detailMedicine && (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Category</p>
                    <p className="font-medium">{detailMedicine.category || "--"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Unit Price</p>
                    <p className="font-medium">
                      {formatCurrency(detailMedicine.price || detailMedicine.unit_price || 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Current Stock</p>
                    <p className="font-medium">
                      {detailMedicine.current_stock ?? detailMedicine.stock ?? 0}{" "}
                      {detailMedicine.unit || "units"}
                    </p>
                  </div>
                </div>

                {detailMedicine.description && (
                  <div>
                    <p className="text-sm text-muted-foreground">Description</p>
                    <p className="text-sm">{detailMedicine.description}</p>
                  </div>
                )}

                <div>
                  <h4 className="mb-2 text-sm font-semibold">Batches</h4>
                  {batches.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No batches recorded
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Batch #</TableHead>
                          <TableHead>Expiry</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead>Supplier</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {batches.map((b: any) => (
                          <TableRow key={b.id}>
                            <TableCell className="font-medium">
                              {b.batch_number}
                            </TableCell>
                            <TableCell>
                              {b.expiry_date ? (
                                <Badge
                                  variant={
                                    new Date(b.expiry_date) < new Date()
                                      ? "destructive"
                                      : "secondary"
                                  }
                                >
                                  {formatDate(b.expiry_date)}
                                </Badge>
                              ) : (
                                "--"
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {b.quantity}
                            </TableCell>
                            <TableCell>{b.supplier_name || "--"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Batch Form Dialog */}
        <Dialog open={batchFormOpen} onOpenChange={setBatchFormOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Batch</DialogTitle>
            </DialogHeader>
            <BatchForm
              medicineId={batchMedicineId}
              onSuccess={() => {
                setBatchFormOpen(false)
                fetchMedicines()
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Stock Adjust Dialog */}
        <Dialog open={stockFormOpen} onOpenChange={setStockFormOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Stock</DialogTitle>
            </DialogHeader>
            <StockAdjustForm
              item={stockMedicine}
              type="medicine"
              onSuccess={() => {
                setStockFormOpen(false)
                fetchMedicines()
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </Shell>
  )
}
