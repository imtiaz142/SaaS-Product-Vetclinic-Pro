"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency } from "@/lib/utils"

const API = "http://localhost:8787/api"

interface LineItem {
  type: string
  description: string
  item_id: string
  quantity: number
  unit_price: number
}

interface InvoiceFormProps {
  initialData?: any
}

export function InvoiceForm({ initialData }: InvoiceFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [clients, setClients] = useState<any[]>([])
  const [pets, setPets] = useState<any[]>([])
  const [medicines, setMedicines] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [settings, setSettings] = useState<any>({ tax_rate: 0 })

  const [formData, setFormData] = useState({
    client_id: initialData?.client_id || "",
    pet_id: initialData?.pet_id || "",
    date: initialData?.date || new Date().toISOString().split("T")[0],
    due_date: initialData?.due_date || "",
    notes: initialData?.notes || "",
    discount_amount: initialData?.discount_amount || 0,
  })

  const [items, setItems] = useState<LineItem[]>(
    initialData?.items || [
      { type: "service", description: "", item_id: "", quantity: 1, unit_price: 0 },
    ]
  )

  useEffect(() => {
    Promise.allSettled([
      fetch(`${API}/clients?limit=200`).then((r) => r.json()),
      fetch(`${API}/medicines?limit=200`).then((r) => r.json()),
      fetch(`${API}/products?limit=200`).then((r) => r.json()),
      fetch(`${API}/settings`).then((r) => r.json()),
    ]).then(([cl, med, prod, sett]) => {
      if (cl.status === "fulfilled")
        setClients(Array.isArray(cl.value) ? cl.value : cl.value.items || [])
      if (med.status === "fulfilled")
        setMedicines(Array.isArray(med.value) ? med.value : med.value.items || [])
      if (prod.status === "fulfilled")
        setProducts(Array.isArray(prod.value) ? prod.value : prod.value.items || [])
      if (sett.status === "fulfilled")
        setSettings(sett.value)
    })
  }, [])

  // Fetch pets when client changes
  useEffect(() => {
    if (formData.client_id) {
      fetch(`${API}/clients/${formData.client_id}/pets`)
        .then((r) => r.json())
        .then((data) => setPets(Array.isArray(data) ? data : data.items || []))
        .catch(() => setPets([]))
    } else {
      setPets([])
    }
  }, [formData.client_id])

  const updateItem = (index: number, field: string, value: any) => {
    setItems((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }

      // Auto-fill price when selecting medicine/product
      if (field === "item_id" && value) {
        const itemType = updated[index].type
        let source: any[] = []
        if (itemType === "medicine") source = medicines
        else if (itemType === "product") source = products

        const found = source.find((s) => String(s.id) === value)
        if (found) {
          updated[index].description = found.name
          updated[index].unit_price = found.price || found.unit_price || 0
        }
      }

      // Reset item_id when type changes
      if (field === "type") {
        updated[index].item_id = ""
        updated[index].description = ""
        updated[index].unit_price = 0
      }

      return updated
    })
  }

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { type: "service", description: "", item_id: "", quantity: 1, unit_price: 0 },
    ])
  }

  const removeItem = (index: number) => {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  )
  const taxRate = settings.tax_rate || 0
  const taxAmount = subtotal * (taxRate / 100)
  const discount = formData.discount_amount || 0
  const total = subtotal + taxAmount - discount

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.client_id) {
      toast({
        title: "Validation Error",
        description: "Please select a client",
        variant: "destructive",
      })
      return
    }
    if (items.some((item) => !item.description && !item.item_id)) {
      toast({
        title: "Validation Error",
        description: "Please fill in all line items",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        items,
        subtotal,
        tax_amount: taxAmount,
        tax_rate: taxRate,
        discount_amount: discount,
        total,
      }
      const url = initialData
        ? `${API}/invoices/${initialData.id}`
        : `${API}/invoices`
      const res = await fetch(url, {
        method: initialData ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Failed")
      const saved = await res.json()
      toast({
        title: "Success",
        description: "Invoice created successfully",
      })
      router.push(`/invoices/${saved.id || initialData?.id}`)
    } catch {
      toast({
        title: "Error",
        description: "Failed to save invoice",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Client & Date Info */}
      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Client *</Label>
              <Select
                value={formData.client_id}
                onValueChange={(v) =>
                  setFormData((prev) => ({ ...prev, client_id: v, pet_id: "" }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.first_name} {c.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Pet</Label>
              <Select
                value={formData.pet_id}
                onValueChange={(v) =>
                  setFormData((prev) => ({ ...prev, pet_id: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select pet (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {pets.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name} ({p.species})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="date">Invoice Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, date: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="due_date">Due Date</Label>
              <Input
                id="due_date"
                type="date"
                value={formData.due_date}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, due_date: e.target.value }))
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Line Items */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Line Items</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item, index) => (
            <div key={index} className="rounded-lg border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Item {index + 1}</span>
                {items.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(index)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-4">
                <div className="space-y-1">
                  <Label>Type</Label>
                  <Select
                    value={item.type}
                    onValueChange={(v) => updateItem(index, "type", v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="service">Service</SelectItem>
                      <SelectItem value="medicine">Medicine</SelectItem>
                      <SelectItem value="product">Product</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {item.type === "service" ? (
                  <div className="space-y-1 md:col-span-3">
                    <Label>Description</Label>
                    <Input
                      value={item.description}
                      onChange={(e) =>
                        updateItem(index, "description", e.target.value)
                      }
                      placeholder="e.g., Consultation, Surgery"
                    />
                  </div>
                ) : (
                  <div className="space-y-1 md:col-span-3">
                    <Label>
                      {item.type === "medicine" ? "Medicine" : "Product"}
                    </Label>
                    <Select
                      value={item.item_id}
                      onValueChange={(v) => updateItem(index, "item_id", v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(item.type === "medicine" ? medicines : products).map(
                          (m) => (
                            <SelectItem key={m.id} value={String(m.id)}>
                              {m.name} ({formatCurrency(m.price || m.unit_price || 0)})
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, "quantity", parseInt(e.target.value) || 1)
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Unit Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.unit_price}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "unit_price",
                        parseFloat(e.target.value) || 0
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Line Total</Label>
                  <Input
                    readOnly
                    value={formatCurrency(item.quantity * item.unit_price)}
                    className="bg-muted"
                  />
                </div>
              </div>
            </div>
          ))}

          <Separator />

          {/* Totals */}
          <div className="ml-auto w-64 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {taxRate > 0 && (
              <div className="flex justify-between text-sm">
                <span>Tax ({taxRate}%)</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span>Discount</span>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="w-24 text-right"
                value={formData.discount_amount}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    discount_amount: parseFloat(e.target.value) || 0,
                  }))
                }
              />
            </div>
            <Separator />
            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
              rows={3}
              placeholder="Additional notes for the invoice..."
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Creating..." : "Create Invoice"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
