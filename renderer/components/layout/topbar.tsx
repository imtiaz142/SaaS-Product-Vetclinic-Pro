"use client"

import React from "react"
import { usePathname } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Breadcrumbs } from "./breadcrumbs"
import { cn } from "@/lib/utils"

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/clients": "Clients & Pets",
  "/medical": "Medical Records",
  "/medicines": "Medicines",
  "/products": "Accessories & Products",
  "/invoices": "Billing & Invoices",
  "/insurance": "Insurance Claims",
  "/suppliers": "Suppliers",
  "/reports": "Reports",
  "/settings": "Settings",
}

function getPageTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  const base = "/" + pathname.split("/").filter(Boolean)[0]
  return pageTitles[base] || "VetClinic Pro"
}

export function Topbar({ className }: { className?: string }) {
  const pathname = usePathname()
  const title = getPageTitle(pathname)

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        className
      )}
    >
      <div className="flex flex-col gap-0.5">
        <Breadcrumbs />
        <h1 className="text-lg font-semibold leading-none tracking-tight">
          {title}
        </h1>
      </div>
      <div className="relative w-64">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Quick search..."
          className="h-9 pl-8 text-sm"
        />
      </div>
    </header>
  )
}
