"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

const API = "http://localhost:8787/api"

interface MedicineFormProps {
  initialData?: any
  mode: "create" | "edit"
  onSuccess?: () => void
}

export function MedicineForm({ initialData, mode, onSuccess }: MedicineFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: initialData?.name || "",
    category: initialData?.category || "",
    description: initialData?.description || "",
    unit: initialData?.unit || "tablet",
    price: initialData?.price || initialData?.unit_price || "",
    min_stock: initialData?.min_stock || initialData?.minimum_stock || "10",
    manufacturer: initialData?.manufacturer || "",
    active_ingredient: initialData?.active_ingredient || "",
    notes: initialData?.notes || "",
  })

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Medicine name is required",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        price: formData.price ? parseFloat(formData.price) : 0,
        min_stock: formData.min_stock ? parseInt(formData.min_stock) : 10,
      }
      const url =
        mode === "create"
          ? `${API}/medicines`
          : `${API}/medicines/${initialData.id}`
      const res = await fetch(url, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Failed")
      toast({
        title: "Success",
        description:
          mode === "create"
            ? "Medicine added successfully"
            : "Medicine updated successfully",
      })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to save medicine",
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
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select
            value={formData.category}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, category: v }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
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
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label>Unit</Label>
          <Select
            value={formData.unit}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, unit: v }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tablet">Tablet</SelectItem>
              <SelectItem value="capsule">Capsule</SelectItem>
              <SelectItem value="ml">ml</SelectItem>
              <SelectItem value="mg">mg</SelectItem>
              <SelectItem value="vial">Vial</SelectItem>
              <SelectItem value="tube">Tube</SelectItem>
              <SelectItem value="bottle">Bottle</SelectItem>
              <SelectItem value="sachet">Sachet</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Unit Price</Label>
          <Input
            id="price"
            name="price"
            type="number"
            step="0.01"
            value={formData.price}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="min_stock">Min Stock Level</Label>
          <Input
            id="min_stock"
            name="min_stock"
            type="number"
            value={formData.min_stock}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="manufacturer">Manufacturer</Label>
          <Input
            id="manufacturer"
            name="manufacturer"
            value={formData.manufacturer}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="active_ingredient">Active Ingredient</Label>
          <Input
            id="active_ingredient"
            name="active_ingredient"
            value={formData.active_ingredient}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={2}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : mode === "create" ? "Add Medicine" : "Update Medicine"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
