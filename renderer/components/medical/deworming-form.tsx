"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

const API = "http://localhost:8787/api"

interface DewormingFormProps {
  petId: string
  initialData?: any
  onSuccess?: () => void
}

export function DewormingForm({
  petId,
  initialData,
  onSuccess,
}: DewormingFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    pet_id: petId,
    product_name: initialData?.product_name || "",
    date_administered:
      initialData?.date_administered ||
      new Date().toISOString().split("T")[0],
    next_due_date: initialData?.next_due_date || "",
    dosage: initialData?.dosage || "",
    vet_name: initialData?.vet_name || "",
    notes: initialData?.notes || "",
  })

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.product_name.trim()) {
      toast({
        title: "Validation Error",
        description: "Product name is required",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const url = initialData
        ? `${API}/dewormings/${initialData.id}`
        : `${API}/dewormings`
      const res = await fetch(url, {
        method: initialData ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      if (!res.ok) throw new Error("Failed")
      toast({
        title: "Success",
        description: "Deworming recorded successfully",
      })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to save deworming record",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="product_name">Product Name *</Label>
        <Input
          id="product_name"
          name="product_name"
          value={formData.product_name}
          onChange={handleChange}
          required
          placeholder="e.g., Drontal, Milbemax"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date_administered">Date Administered *</Label>
          <Input
            id="date_administered"
            name="date_administered"
            type="date"
            value={formData.date_administered}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="next_due_date">Next Due Date</Label>
          <Input
            id="next_due_date"
            name="next_due_date"
            type="date"
            value={formData.next_due_date}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="dosage">Dosage</Label>
          <Input
            id="dosage"
            name="dosage"
            value={formData.dosage}
            onChange={handleChange}
            placeholder="e.g., 1 tablet"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vet_name">Veterinarian</Label>
          <Input
            id="vet_name"
            name="vet_name"
            value={formData.vet_name}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          rows={2}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : "Record Deworming"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
