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

interface StockAdjustFormProps {
  item: any
  type: "medicine" | "product"
  onSuccess?: () => void
}

export function StockAdjustForm({ item, type, onSuccess }: StockAdjustFormProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    adjustment_type: "add",
    quantity: "",
    reason: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.quantity || parseInt(formData.quantity) <= 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid quantity",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const endpoint = type === "medicine" ? "medicines" : "products"
      const res = await fetch(`${API}/${endpoint}/${item.id}/stock-adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          quantity: parseInt(formData.quantity),
        }),
      })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Stock adjusted successfully" })
      onSuccess?.()
    } catch {
      toast({
        title: "Error",
        description: "Failed to adjust stock",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg bg-muted p-3">
        <p className="text-sm">
          <span className="font-medium">{item?.name}</span>
          <br />
          Current stock:{" "}
          <span className="font-semibold">
            {item?.current_stock ?? item?.stock ?? 0} {item?.unit || "units"}
          </span>
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Adjustment Type</Label>
          <Select
            value={formData.adjustment_type}
            onValueChange={(v) =>
              setFormData((prev) => ({ ...prev, adjustment_type: v }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="add">Add Stock</SelectItem>
              <SelectItem value="remove">Remove Stock</SelectItem>
              <SelectItem value="set">Set Stock Level</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="quantity">Quantity *</Label>
          <Input
            id="quantity"
            type="number"
            min="1"
            value={formData.quantity}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, quantity: e.target.value }))
            }
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reason">Reason</Label>
        <Textarea
          id="reason"
          value={formData.reason}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, reason: e.target.value }))
          }
          rows={2}
          placeholder="e.g., Received shipment, Damaged goods, Correction"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Adjusting..." : "Adjust Stock"}
        </Button>
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
