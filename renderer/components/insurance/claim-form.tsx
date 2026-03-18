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

interface ClaimFormProps {
  initialData?: any
  mode: "create" | "edit"
  onSuccess?: () => void
}

export function ClaimForm({ initialData, mode, onSuccess }: ClaimFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [clients, setClients] = useState<any[]>([])
  const [pets, setPets] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])

  const [formData, setFormData] = useState({
    client_id: initialData?.client_id || "",
    pet_id: initialData?.pet_id || "",
    invoice_id: initialData?.invoice_id || "",
    insurance_company: initialData?.insurance_company || "",
    policy_number: initialData?.policy_number || "",
    date: initialData?.date || new Date().toISOString().split("T")[0],
    amount: initialData?.amount || "",
    status: initialData?.status || "draft",
    diagnosis: initialData?.diagnosis || "",
    treatment_description: initialData?.treatment_description || "",
    notes: initialData?.notes || "",
  })

  useEffect(() => {
    fetch(`${API}/clients?limit=200`)
      .then((r) => r.json())
      .then((data) => setClients(Array.isArray(data) ? data : data.items || []))
      .catch(console.error)
  }, [])

  useEffect(() => {
    if (formData.client_id) {
      Promise.allSettled([
        fetch(`${API}/clients/${formData.client_id}/pets`).then((r) => r.json()),
        fetch(`${API}/clients/${formData.client_id}/invoices`).then((r) => r.json()),
      ]).then(([p, inv]) => {
        if (p.status === "fulfilled") setPets(Array.isArray(p.value) ? p.value : p.value.items || [])
        if (inv.status === "fulfilled") setInvoices(Array.isArray(inv.value) ? inv.value : inv.value.items || [])
      })
    }
  }, [formData.client_id])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.client_id || !formData.insurance_company) {
      toast({
        title: "Validation Error",
        description: "Client and insurance company are required",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        amount: formData.amount ? parseFloat(formData.amount) : 0,
      }
      const url =
        mode === "create"
          ? `${API}/insurance-claims`
          : `${API}/insurance-claims/${initialData.id}`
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
            ? "Claim created successfully"
            : "Claim updated successfully",
      })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to save claim",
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
          <Label>Client *</Label>
          <Select
            value={formData.client_id}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, client_id: v, pet_id: "", invoice_id: "" }))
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
              <SelectValue placeholder="Select pet" />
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
          <Label htmlFor="insurance_company">Insurance Company *</Label>
          <Input
            id="insurance_company"
            name="insurance_company"
            value={formData.insurance_company}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="policy_number">Policy Number</Label>
          <Input
            id="policy_number"
            name="policy_number"
            value={formData.policy_number}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="date">Claim Date</Label>
          <Input
            id="date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Claim Amount</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            value={formData.amount}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={formData.status}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, status: v }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Related Invoice</Label>
        <Select
          value={formData.invoice_id}
          onValueChange={(v) =>
            setFormData((prev) => ({ ...prev, invoice_id: v }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select invoice (optional)" />
          </SelectTrigger>
          <SelectContent>
            {invoices.map((inv) => (
              <SelectItem key={inv.id} value={String(inv.id)}>
                {inv.invoice_number || `INV-${inv.id}`} - ${inv.total || 0}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
        <Label htmlFor="treatment_description">Treatment Description</Label>
        <Textarea
          id="treatment_description"
          name="treatment_description"
          value={formData.treatment_description}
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
          {submitting
            ? "Saving..."
            : mode === "create"
            ? "Create Claim"
            : "Update Claim"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
