"use client"

import React from "react"
import { Sidebar } from "./sidebar"
import { Topbar } from "./topbar"

interface ShellProps {
  children: React.ReactNode
}

export function Shell({ children }: ShellProps) {
  return (
    <div className="relative min-h-screen">
      <Sidebar />
      {/* Content area: margin-left matches expanded sidebar width.
          The sidebar handles its own collapsed state internally;
          for simplicity the content area uses the expanded width
          and lets the sidebar overlay when collapsed. */}
      <div className="pl-64 transition-all duration-300">
        <Topbar />
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
