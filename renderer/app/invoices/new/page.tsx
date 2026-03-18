import { Shell } from "@/components/layout/shell"
import { InvoiceForm } from "@/components/invoices/invoice-form"

export default function NewInvoicePage() {
  return (
    <Shell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">New Invoice</h2>
          <p className="text-muted-foreground">
            Create a new invoice for a client
          </p>
        </div>
        <InvoiceForm />
      </div>
    </Shell>
  )
}
