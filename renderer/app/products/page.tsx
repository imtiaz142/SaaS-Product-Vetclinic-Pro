"use client"

import React, { useState, useEffect } from "react"
import {
  Plus,
  Search,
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
import { Card, CardContent } from "@/components/ui/card"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ProductForm } from "@/components/products/product-form"
import { StockAdjustForm } from "@/components/medicines/stock-adjust-form"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function ProductsPage() {
  const { toast } = useToast()
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editData, setEditData] = useState<any>(null)
  const [stockFormOpen, setStockFormOpen] = useState(false)
  const [stockProduct, setStockProduct] = useState<any>(null)
  const limit = 20

  const fetchProducts = () => {
    setLoading(true)
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    })
    if (search) params.set("search", search)
    if (category !== "all") params.set("category", category)

    fetch(`${API}/products?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.items || data)
        setTotalPages(data.total_pages || Math.ceil((data.total || 0) / limit) || 1)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchProducts()
  }, [page, search, category])

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`${API}/products/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Product deleted successfully" })
      fetchProducts()
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete product",
        variant: "destructive",
      })
    }
  }

  const getStockBadge = (product: any) => {
    const stock = product.current_stock ?? product.stock ?? 0
    const minStock = product.min_stock ?? 10
    if (stock === 0) return <Badge variant="destructive">Out of Stock</Badge>
    if (stock <= minStock) return <Badge variant="secondary">Low Stock</Badge>
    return <Badge>In Stock</Badge>
  }

  return (
    <Shell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Accessories & Products
            </h2>
            <p className="text-muted-foreground">
              Manage product inventory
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
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editData ? "Edit Product" : "Add Product"}
                </DialogTitle>
              </DialogHeader>
              <ProductForm
                initialData={editData}
                mode={editData ? "edit" : "create"}
                onSuccess={() => {
                  setFormOpen(false)
                  setEditData(null)
                  fetchProducts()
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
              placeholder="Search products..."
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
              <SelectItem value="food">Food</SelectItem>
              <SelectItem value="accessories">Accessories</SelectItem>
              <SelectItem value="grooming">Grooming</SelectItem>
              <SelectItem value="toys">Toys</SelectItem>
              <SelectItem value="hygiene">Hygiene</SelectItem>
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
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Package className="mb-4 h-12 w-12" />
                <p className="text-lg font-medium">No products found</p>
                <p className="text-sm">Add your first product to get started</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Stock</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((prod: any) => (
                      <TableRow key={prod.id}>
                        <TableCell className="font-medium">
                          {prod.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {prod.category || "--"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(prod.price || prod.unit_price || 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          {prod.current_stock ?? prod.stock ?? 0}
                        </TableCell>
                        <TableCell>{getStockBadge(prod)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditData(prod)
                                  setFormOpen(true)
                                }}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setStockProduct(prod)
                                  setStockFormOpen(true)
                                }}
                              >
                                <Plus className="mr-2 h-4 w-4" />
                                Adjust Stock
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDelete(prod.id)}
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

        {/* Stock Adjust Dialog */}
        <Dialog open={stockFormOpen} onOpenChange={setStockFormOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Stock</DialogTitle>
            </DialogHeader>
            <StockAdjustForm
              item={stockProduct}
              type="product"
              onSuccess={() => {
                setStockFormOpen(false)
                fetchProducts()
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </Shell>
  )
}
