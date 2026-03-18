import { Shell } from "@/components/layout/shell"
import { ClientForm } from "@/components/clients/client-form"

export default function NewClientPage() {
  return (
    <Shell>
      <ClientForm mode="create" />
    </Shell>
  )
}
