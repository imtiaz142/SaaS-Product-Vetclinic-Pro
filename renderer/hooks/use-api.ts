"use client"

import { useState, useEffect, useCallback } from "react"

const API_BASE = "http://localhost:8787/api"

interface UseApiOptions {
  immediate?: boolean
}

interface UseApiResult<T> {
  data: T | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useApi<T>(
  endpoint: string,
  params?: Record<string, string | number | undefined>,
  options: UseApiOptions = { immediate: true }
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const searchParams = new URLSearchParams()
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            searchParams.set(key, String(value))
          }
        })
      }
      const url = `${API_BASE}${endpoint}${searchParams.toString() ? `?${searchParams}` : ""}`
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      }
      const json = await res.json()
      setData(json)
    } catch (err: any) {
      setError(err.message || "Failed to fetch data")
    } finally {
      setLoading(false)
    }
  }, [endpoint, JSON.stringify(params)])

  useEffect(() => {
    if (options.immediate) {
      fetchData()
    }
  }, [fetchData, options.immediate])

  return { data, loading, error, refetch: fetchData }
}

export async function apiCall<T>(
  endpoint: string,
  options?: {
    method?: string
    body?: any
    params?: Record<string, string | number | undefined>
  }
): Promise<T> {
  const { method = "GET", body, params } = options || {}
  const searchParams = new URLSearchParams()
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value))
      }
    })
  }
  const url = `${API_BASE}${endpoint}${searchParams.toString() ? `?${searchParams}` : ""}`

  const fetchOptions: RequestInit = {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }

  const res = await fetch(url, fetchOptions)
  if (!res.ok) {
    const errorBody = await res.text()
    throw new Error(errorBody || `HTTP ${res.status}: ${res.statusText}`)
  }

  if (res.status === 204) return null as T
  return res.json()
}

export async function apiUpload(
  endpoint: string,
  file: File,
  additionalData?: Record<string, string>
): Promise<any> {
  const formData = new FormData()
  formData.append("file", file)
  if (additionalData) {
    Object.entries(additionalData).forEach(([key, value]) => {
      formData.append(key, value)
    })
  }
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    body: formData,
  })
  if (!res.ok) {
    throw new Error(`Upload failed: HTTP ${res.status}`)
  }
  return res.json()
}

export async function apiDownloadBlob(endpoint: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}${endpoint}`)
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`)
  return res.blob()
}
