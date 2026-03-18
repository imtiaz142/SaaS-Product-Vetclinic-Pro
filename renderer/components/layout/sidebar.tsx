"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  PawPrint,
  LayoutDashboard,
  Users,
  FileText,
  Pill,
  Package,
  Receipt,
  Shield,
  Truck,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const STORAGE_KEY = "vetclinic-sidebar-collapsed"

interface NavItem {
  label: string
  icon: React.ElementType
  route: string
  badge?: number
}

const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, route: "/" },
  { label: "Clients & Pets", icon: Users, route: "/clients" },
  { label: "Medical Records", icon: FileText, route: "/medical" },
  { label: "Medicines", icon: Pill, route: "/medicines" },
  { label: "Accessories & Products", icon: Package, route: "/products" },
  { label: "Billing & Invoices", icon: Receipt, route: "/invoices" },
  { label: "Insurance Claims", icon: Shield, route: "/insurance" },
  { label: "Suppliers", icon: Truck, route: "/suppliers" },
  { label: "Reports", icon: BarChart3, route: "/reports" },
  { label: "Settings", icon: Settings, route: "/settings" },
]

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [badges, setBadges] = useState<{ lowStock: number; expiringMeds: number }>({
    lowStock: 0,
    expiringMeds: 0,
  })

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored !== null) {
      setCollapsed(stored === "true")
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(collapsed))
  }, [collapsed])

  useEffect(() => {
    async function fetchBadges() {
      try {
        const [stockRes, medsRes] = await Promise.allSettled([
          fetch("/api/products/low-stock-count"),
          fetch("/api/medicines/expiring-count"),
        ])
        const lowStock =
          stockRes.status === "fulfilled" && stockRes.value.ok
            ? (await stockRes.value.json()).count
            : 0
        const expiringMeds =
          medsRes.status === "fulfilled" && medsRes.value.ok
            ? (await medsRes.value.json()).count
            : 0
        setBadges({ lowStock, expiringMeds })
      } catch {
        // silently fail — badges are optional
      }
    }
    fetchBadges()
  }, [])

  function getBadge(route: string): number | undefined {
    if (route === "/products" && badges.lowStock > 0) return badges.lowStock
    if (route === "/medicines" && badges.expiringMeds > 0) return badges.expiringMeds
    return undefined
  }

  function isActive(route: string): boolean {
    if (route === "/") return pathname === "/"
    return pathname.startsWith(route)
  }

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col border-r bg-card transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center border-b px-4">
        <PawPrint className="h-6 w-6 shrink-0 text-primary" />
        {!collapsed && (
          <span className="ml-2 text-lg font-bold tracking-tight text-foreground">
            VetClinic Pro
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.route)
            const badge = getBadge(item.route)
            const Icon = item.icon

            return (
              <li key={item.route}>
                <Link
                  href={item.route}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    collapsed && "justify-center px-0"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge !== undefined && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-semibold text-destructive-foreground">
                          {badge}
                        </span>
                      )}
                    </>
                  )}
                  {collapsed && badge !== undefined && (
                    <span className="absolute right-1 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-semibold text-destructive-foreground">
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <div className="border-t p-2">
        <Button
          variant="ghost"
          size="icon"
          className="w-full"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>
    </aside>
  )
}
