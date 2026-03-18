"use client"

import React, { useState, useEffect } from "react"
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

interface VisitFormProps {
  initialData?: any
  petId?: string
  onSuccess?: () => void
}

export function VisitForm({ initialData, petId, onSuccess }: VisitFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [pets, setPets] = useState<any[]>([])
  const [formData, setFormData] = useState({
    pet_id: initialData?.pet_id || petId || "",
    visit_date: initialData?.visit_date || new Date().toISOString().split("T")[0],
    visit_type: initialData?.visit_type || "checkup",
    symptoms: initialData?.symptoms || "",
    diagnosis: initialData?.diagnosis || "",
    treatment: initialData?.treatment || "",
    vet_name: initialData?.vet_name || "",
    weight: initialData?.weight || "",
    temperature: initialData?.temperature || "",
    notes: initialData?.notes || "",
  })

  useEffect(() => {
    fetch(`${API}/pets?limit=200`)
      .then((r) => r.json())
      .then((data) => setPets(Array.isArray(data) ? data : data.items || []))
      .catch(console.error)
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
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

    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
      }
      const url = initialData
        ? `${API}/visits/${initialData.id}`
        : `${API}/visits`
      const res = await fetch(url, {
        method: initialData ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Failed")
      toast({
        title: "Success",
        description: initialData
          ? "Visit updated successfully"
          : "Visit recorded successfully",
      })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to save visit",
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
          <Label htmlFor="pet_id">Pet *</Label>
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
                  {pet.client_name ? ` - ${pet.client_name}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="visit_date">Visit Date *</Label>
          <Input
            id="visit_date"
            name="visit_date"
            type="date"
            value={formData.visit_date}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="visit_type">Visit Type *</Label>
          <Select
            value={formData.visit_type}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, visit_type: v }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="checkup">Check-up</SelectItem>
              <SelectItem value="vaccination">Vaccination</SelectItem>
              <SelectItem value="surgery">Surgery</SelectItem>
              <SelectItem value="emergency">Emergency</SelectItem>
              <SelectItem value="follow_up">Follow-up</SelectItem>
              <SelectItem value="grooming">Grooming</SelectItem>
              <SelectItem value="dental">Dental</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="weight">Weight (kg)</Label>
          <Input
            id="weight"
            name="weight"
            type="number"
            step="0.1"
            value={formData.weight}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="temperature">Temperature (C)</Label>
          <Input
            id="temperature"
            name="temperature"
            type="number"
            step="0.1"
            value={formData.temperature}
            onChange={handleChange}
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

      <div className="space-y-2">
        <Label htmlFor="symptoms">Symptoms</Label>
        <Textarea
          id="symptoms"
          name="symptoms"
          value={formData.symptoms}
          onChange={handleChange}
          rows={2}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="diagnosis">Diagnosis</Label>
        <Textarea
          id="diagnosis"
          name="diagnosis"
          value={formData.diagnosis}
          onChange={handleChange}
          rows={2}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="treatment">Treatment</Label>
        <Textarea
          id="treatment"
          name="treatment"
          value={formData.treatment}
          onChange={handleChange}
          rows={2}
        />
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
          {submitting ? "Saving..." : initialData ? "Update Visit" : "Record Visit"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
