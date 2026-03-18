"use client"

import React, { useState, useEffect } from "react"
import { Plus, Trash2 } from "lucide-react"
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
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"

const API = "http://localhost:8787/api"

interface PrescriptionItem {
  medicine_id: string
  medicine_name: string
  dosage: string
  frequency: string
  duration: string
  quantity: number
  instructions: string
}

interface PrescriptionFormProps {
  initialData?: any
  petId?: string
  visitId?: string
  onSuccess?: () => void
}

export function PrescriptionForm({
  initialData,
  petId,
  visitId,
  onSuccess,
}: PrescriptionFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [pets, setPets] = useState<any[]>([])
  const [medicines, setMedicines] = useState<any[]>([])
  const [formData, setFormData] = useState({
    pet_id: initialData?.pet_id || petId || "",
    visit_id: initialData?.visit_id || visitId || "",
    date: initialData?.date || new Date().toISOString().split("T")[0],
    vet_name: initialData?.vet_name || "",
    notes: initialData?.notes || "",
  })
  const [items, setItems] = useState<PrescriptionItem[]>(
    initialData?.items || [
      {
        medicine_id: "",
        medicine_name: "",
        dosage: "",
        frequency: "",
        duration: "",
        quantity: 1,
        instructions: "",
      },
    ]
  )

  useEffect(() => {
    Promise.allSettled([
      fetch(`${API}/pets?limit=200`).then((r) => r.json()),
      fetch(`${API}/medicines?limit=200`).then((r) => r.json()),
    ]).then(([p, m]) => {
      if (p.status === "fulfilled")
        setPets(Array.isArray(p.value) ? p.value : p.value.items || [])
      if (m.status === "fulfilled")
        setMedicines(Array.isArray(m.value) ? m.value : m.value.items || [])
    })
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const updateItem = (index: number, field: string, value: any) => {
    setItems((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      if (field === "medicine_id") {
        const med = medicines.find((m) => String(m.id) === value)
        if (med) updated[index].medicine_name = med.name
      }
      return updated
    })
  }

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        medicine_id: "",
        medicine_name: "",
        dosage: "",
        frequency: "",
        duration: "",
        quantity: 1,
        instructions: "",
      },
    ])
  }

  const removeItem = (index: number) => {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.pet_id) {
      toast({
        title: "Validation Error",
        description: "Please select a pet",
        variant: "destructive",
      })
      return
    }
    if (items.some((item) => !item.medicine_id)) {
      toast({
        title: "Validation Error",
        description: "Please select a medicine for each item",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload = { ...formData, items }
      const url = initialData
        ? `${API}/prescriptions/${initialData.id}`
        : `${API}/prescriptions`
      const res = await fetch(url, {
        method: initialData ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Failed")
      toast({
        title: "Success",
        description: "Prescription saved successfully",
      })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to save prescription",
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
          <Label>Pet *</Label>
          <Select
            value={formData.pet_id}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, pet_id: v }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select pet" />
            </SelectTrigger>
            <SelectContent>
              {pets.map((pet) => (
                <SelectItem key={pet.id} value={String(pet.id)}>
                  {pet.name} ({pet.species})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date *</Label>
          <Input
            id="date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
        </div>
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

      <Separator />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">Medicine Items</Label>
          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>
        </div>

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

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label>Medicine *</Label>
                <Select
                  value={item.medicine_id}
                  onValueChange={(v) => updateItem(index, "medicine_id", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select medicine" />
                  </SelectTrigger>
                  <SelectContent>
                    {medicines.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Dosage</Label>
                <Input
                  value={item.dosage}
                  onChange={(e) => updateItem(index, "dosage", e.target.value)}
                  placeholder="e.g., 5mg"
                />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-1">
                <Label>Frequency</Label>
                <Input
                  value={item.frequency}
                  onChange={(e) =>
                    updateItem(index, "frequency", e.target.value)
                  }
                  placeholder="e.g., Twice daily"
                />
              </div>
              <div className="space-y-1">
                <Label>Duration</Label>
                <Input
                  value={item.duration}
                  onChange={(e) =>
                    updateItem(index, "duration", e.target.value)
                  }
                  placeholder="e.g., 7 days"
                />
              </div>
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
            </div>

            <div className="space-y-1">
              <Label>Instructions</Label>
              <Input
                value={item.instructions}
                onChange={(e) =>
                  updateItem(index, "instructions", e.target.value)
                }
                placeholder="e.g., Give with food"
              />
            </div>
          </div>
        ))}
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
          {submitting ? "Saving..." : "Save Prescription"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
