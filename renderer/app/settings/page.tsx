"use client"

import React, { useState, useEffect } from "react"
import {
  Save,
  Upload,
  Download,
  Database,
  Loader2,
} from "lucide-react"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { useToast } from "@/hooks/use-toast"

const API = "http://localhost:8787/api"

export default function SettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [backingUp, setBackingUp] = useState(false)
  const [restoring, setRestoring] = useState(false)

  const [formData, setFormData] = useState({
    clinic_name: "",
    address: "",
    city: "",
    phone: "",
    email: "",
    website: "",
    tax_rate: "0",
    currency: "USD",
    currency_symbol: "$",
    invoice_prefix: "INV",
    invoice_notes: "",
    working_hours: "",
  })

  useEffect(() => {
    setLoading(true)
    fetch(`${API}/settings`)
      .then((r) => r.json())
      .then((data) => {
        setFormData({
          clinic_name: data.clinic_name || "",
          address: data.address || "",
          city: data.city || "",
          phone: data.phone || "",
          email: data.email || "",
          website: data.website || "",
          tax_rate: String(data.tax_rate || 0),
          currency: data.currency || "USD",
          currency_symbol: data.currency_symbol || "$",
          invoice_prefix: data.invoice_prefix || "INV",
          invoice_notes: data.invoice_notes || "",
          working_hours: data.working_hours || "",
        })
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...formData,
        tax_rate: parseFloat(formData.tax_rate) || 0,
      }
      const res = await fetch(`${API}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Settings saved successfully" })
    } catch {
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formDataObj = new FormData()
    formDataObj.append("logo", file)

    try {
      const res = await fetch(`${API}/settings/logo`, {
        method: "POST",
        body: formDataObj,
      })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Logo uploaded successfully" })
    } catch {
      toast({
        title: "Error",
        description: "Failed to upload logo",
        variant: "destructive",
      })
    }
  }

  const handleBackup = async () => {
    setBackingUp(true)
    try {
      const res = await fetch(`${API}/settings/backup`, { method: "POST" })
      if (!res.ok) throw new Error("Failed")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `vetclinic-backup-${new Date().toISOString().split("T")[0]}.json`
      a.click()
      window.URL.revokeObjectURL(url)
      toast({ title: "Success", description: "Backup created and downloaded" })
    } catch {
      toast({
        title: "Error",
        description: "Failed to create backup",
        variant: "destructive",
      })
    } finally {
      setBackingUp(false)
    }
  }

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setRestoring(true)
    const formDataObj = new FormData()
    formDataObj.append("backup", file)

    try {
      const res = await fetch(`${API}/settings/restore`, {
        method: "POST",
        body: formDataObj,
      })
      if (!res.ok) throw new Error("Failed")
      toast({
        title: "Success",
        description: "Data restored successfully. Refreshing...",
      })
      setTimeout(() => window.location.reload(), 1500)
    } catch {
      toast({
        title: "Error",
        description: "Failed to restore data",
        variant: "destructive",
      })
    } finally {
      setRestoring(false)
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-96 w-full" />
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
          <p className="text-muted-foreground">
            Configure your clinic settings
          </p>
        </div>

        <form onSubmit={handleSave}>
          {/* Clinic Information */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Clinic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="clinic_name">Clinic Name</Label>
                  <Input
                    id="clinic_name"
                    name="clinic_name"
                    value={formData.clinic_name}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="working_hours">Working Hours</Label>
                <Input
                  id="working_hours"
                  name="working_hours"
                  value={formData.working_hours}
                  onChange={handleChange}
                  placeholder="e.g., Mon-Fri 9:00 AM - 6:00 PM"
                />
              </div>

              <div className="space-y-2">
                <Label>Clinic Logo</Label>
                <div className="flex items-center gap-4">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="max-w-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG up to 2MB
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Billing Settings */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Billing Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="tax_rate">Tax Rate (%)</Label>
                  <Input
                    id="tax_rate"
                    name="tax_rate"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.tax_rate}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(v) =>
                      setFormData((prev) => ({ ...prev, currency: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD - US Dollar</SelectItem>
                      <SelectItem value="EUR">EUR - Euro</SelectItem>
                      <SelectItem value="GBP">GBP - British Pound</SelectItem>
                      <SelectItem value="PKR">PKR - Pakistani Rupee</SelectItem>
                      <SelectItem value="INR">INR - Indian Rupee</SelectItem>
                      <SelectItem value="AED">AED - UAE Dirham</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency_symbol">Currency Symbol</Label>
                  <Input
                    id="currency_symbol"
                    name="currency_symbol"
                    value={formData.currency_symbol}
                    onChange={handleChange}
                    maxLength={3}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="invoice_prefix">Invoice Prefix</Label>
                  <Input
                    id="invoice_prefix"
                    name="invoice_prefix"
                    value={formData.invoice_prefix}
                    onChange={handleChange}
                    maxLength={10}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="invoice_notes">Default Invoice Notes</Label>
                <Textarea
                  id="invoice_notes"
                  name="invoice_notes"
                  value={formData.invoice_notes}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Thank you for choosing our clinic..."
                />
              </div>
            </CardContent>
          </Card>

          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </form>

        <Separator />

        {/* Backup & Restore */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Backup & Restore
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Create a backup of all your clinic data or restore from a
              previous backup file.
            </p>

            <div className="flex flex-wrap gap-4">
              <Button
                variant="outline"
                onClick={handleBackup}
                disabled={backingUp}
              >
                {backingUp ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                {backingUp ? "Creating Backup..." : "Download Backup"}
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline">
                    <Upload className="mr-2 h-4 w-4" />
                    Restore from Backup
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Restore from Backup</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will replace all current data with the backup data.
                      This action cannot be undone. Make sure to create a
                      backup of your current data first.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="py-4">
                    <Input
                      type="file"
                      accept=".json"
                      onChange={handleRestore}
                      disabled={restoring}
                    />
                    {restoring && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                        Restoring data...
                      </p>
                    )}
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </Shell>
  )
}
