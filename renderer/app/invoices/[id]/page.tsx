"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  Download,
  CreditCard,
  Printer,
  ArrowLeft,
} from "lucide-react"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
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
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDate } from "@/lib/utils"

const API = "http://localhost:8787/api"

export default function InvoiceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const id = params.id as string

  const [invoice, setInvoice] = useState<any>(null)
  const [payments, setPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentData, setPaymentData] = useState({
    amount: "",
    method: "cash",
    reference: "",
    date: new Date().toISOString().split("T")[0],
  })
  const [submitting, setSubmitting] = useState(false)

  const fetchData = useCallback(() => {
    setLoading(true)
    Promise.allSettled([
      fetch(`${API}/invoices/${id}`).then((r) => r.json()),
      fetch(`${API}/invoices/${id}/payments`).then((r) => r.json()),
    ])
      .then(([inv, pay]) => {
        if (inv.status === "fulfilled") setInvoice(inv.value)
        if (pay.status === "fulfilled")
          setPayments(Array.isArray(pay.value) ? pay.value : pay.value.items || [])
      })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paymentData.amount || parseFloat(paymentData.amount) <= 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid payment amount",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${API}/invoices/${id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...paymentData,
          amount: parseFloat(paymentData.amount),
        }),
      })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Success", description: "Payment recorded successfully" })
      setPaymentOpen(false)
      setPaymentData({
        amount: "",
        method: "cash",
        reference: "",
        date: new Date().toISOString().split("T")[0],
      })
      fetchData()
    } catch {
      toast({
        title: "Error",
        description: "Failed to record payment",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownloadPDF = async () => {
    try {
      const res = await fetch(`${API}/invoices/${id}/pdf`)
      if (!res.ok) throw new Error("Failed")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice-${invoice?.invoice_number || id}.pdf`
      a.click()
      window.URL.revokeObjectURL(url)
      toast({ title: "Success", description: "PDF downloaded" })
    } catch {
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      })
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge>Paid</Badge>
      case "partial":
        return <Badge variant="secondary">Partial</Badge>
      case "overdue":
        return <Badge variant="destructive">Overdue</Badge>
      case "cancelled":
        return <Badge variant="outline">Cancelled</Badge>
      default:
        return <Badge variant="secondary">{status || "Pending"}</Badge>
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </Shell>
    )
  }

  if (!invoice) {
    return (
      <Shell>
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-lg font-medium text-muted-foreground">
            Invoice not found
          </p>
          <Link href="/invoices">
            <Button variant="outline" className="mt-4">
              Back to Invoices
            </Button>
          </Link>
        </div>
      </Shell>
    )
  }

  const items = invoice.items || []
  const subtotal = items.reduce(
    (sum: number, item: any) => sum + (item.quantity || 0) * (item.unit_price || 0),
    0
  )
  const tax = invoice.tax_amount || 0
  const total = invoice.total || subtotal + tax
  const paidAmount = invoice.paid_amount || payments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
  const balance = total - paidAmount

  return (
    <Shell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-2xl font-bold tracking-tight">
                {invoice.invoice_number || `Invoice #${id}`}
              </h2>
              {getStatusBadge(invoice.status)}
            </div>
            <p className="ml-10 text-muted-foreground">
              {invoice.client_name && `Client: ${invoice.client_name}`}
              {invoice.pet_name && ` | Pet: ${invoice.pet_name}`}
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
              <DialogTrigger asChild>
                <Button
                  disabled={invoice.status === "paid" || invoice.status === "cancelled"}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Record Payment
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Record Payment</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleRecordPayment} className="space-y-4">
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <p>Total: {formatCurrency(total)}</p>
                    <p>Paid: {formatCurrency(paidAmount)}</p>
                    <p className="font-semibold">
                      Balance: {formatCurrency(balance)}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount *</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      max={balance}
                      value={paymentData.amount}
                      onChange={(e) =>
                        setPaymentData((prev) => ({
                          ...prev,
                          amount: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Payment Method</Label>
                      <Select
                        value={paymentData.method}
                        onValueChange={(v) =>
                          setPaymentData((prev) => ({ ...prev, method: v }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="card">Card</SelectItem>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="check">Check</SelectItem>
                          <SelectItem value="online">Online</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pay_date">Date</Label>
                      <Input
                        id="pay_date"
                        type="date"
                        value={paymentData.date}
                        onChange={(e) =>
                          setPaymentData((prev) => ({
                            ...prev,
                            date: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reference">Reference</Label>
                    <Input
                      id="reference"
                      value={paymentData.reference}
                      onChange={(e) =>
                        setPaymentData((prev) => ({
                          ...prev,
                          reference: e.target.value,
                        }))
                      }
                      placeholder="Transaction ID, check number, etc."
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button type="submit" disabled={submitting}>
                      {submitting ? "Processing..." : "Record Payment"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPaymentOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            <Button variant="outline" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-4 w-4" />
              PDF
            </Button>
          </div>
        </div>

        {/* Invoice Info */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Date</p>
              <p className="font-medium">
                {formatDate(invoice.date || invoice.created_at)}
              </p>
              {invoice.due_date && (
                <>
                  <p className="mt-2 text-sm text-muted-foreground">Due Date</p>
                  <p className="font-medium">{formatDate(invoice.due_date)}</p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{formatCurrency(total)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Balance Due</p>
              <p className={`text-2xl font-bold ${balance > 0 ? "text-red-600" : "text-green-600"}`}>
                {formatCurrency(balance)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Line Items */}
        <Card>
          <CardHeader>
            <CardTitle>Line Items</CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No line items
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">
                        {item.description || item.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {item.type || "service"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.unit_price || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(
                          (item.quantity || 0) * (item.unit_price || 0)
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={4} className="text-right">
                      Subtotal
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(subtotal)}
                    </TableCell>
                  </TableRow>
                  {tax > 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-right">
                        Tax
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(tax)}
                      </TableCell>
                    </TableRow>
                  )}
                  {invoice.discount_amount > 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-right">
                        Discount
                      </TableCell>
                      <TableCell className="text-right">
                        -{formatCurrency(invoice.discount_amount)}
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow>
                    <TableCell colSpan={4} className="text-right font-bold">
                      Total
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {formatCurrency(total)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No payments recorded
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell>
                        {formatDate(p.date || p.created_at)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{p.method}</Badge>
                      </TableCell>
                      <TableCell>{p.reference || "--"}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(p.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right font-bold">
                      Total Paid
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {formatCurrency(paidAmount)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Notes */}
        {invoice.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{invoice.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Shell>
  )
}
