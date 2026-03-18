"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

const API = "http://localhost:8787/api"

interface BatchFormProps {
  medicineId: string
  onSuccess?: () => void
}

export function BatchForm({ medicineId, onSuccess }: BatchFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [formData, setFormData] = useState({
    medicine_id: medicineId,
    batch_number: "",
    quantity: "",
    purchase_price: "",
    expiry_date: "",
    manufacture_date: "",
    supplier_id: "",
  })

  useEffect(() => {
    fetch(`${API}/suppliers?limit=200`)
      .then((r) => r.json())
      .then((data) => setSuppliers(Array.isArray(data) ? data : data.items || []))
      .catch(console.error)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.batch_number.trim() || !formData.quantity) {
      toast({
        title: "Validation Error",
        description: "Batch number and quantity are required",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        quantity: parseInt(formData.quantity),
        purchase_price: formData.purchase_price
          ? parseFloat(formData.purchase_price)
          : null,
      }
      const res = await fetch(`${API}/medicines/${medicineId}/batches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Batch added successfully" })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to add batch",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="batch_number">Batch Number *</Label>
          <Input
            id="batch_number"
            name="batch_number"
            value={formData.batch_number}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="quantity">Quantity *</Label>
          <Input
            id="quantity"
            name="quantity"
            type="number"
            min="1"
            value={formData.quantity}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="manufacture_date">Manufacture Date</Label>
          <Input
            id="manufacture_date"
            name="manufacture_date"
            type="date"
            value={formData.manufacture_date}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expiry_date">Expiry Date</Label>
          <Input
            id="expiry_date"
            name="expiry_date"
            type="date"
            value={formData.expiry_date}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="purchase_price">Purchase Price</Label>
          <Input
            id="purchase_price"
            name="purchase_price"
            type="number"
            step="0.01"
            value={formData.purchase_price}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label>Supplier</Label>
          <Select
            value={formData.supplier_id}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, supplier_id: v }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select supplier" />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Adding..." : "Add Batch"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
