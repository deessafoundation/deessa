"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { notifications } from "@/lib/notifications"
import type { EventPageConfig } from "@/lib/types/event-page-config"

interface EventPageConfigContextValue {
  eventId: string
  config: EventPageConfig | null
  loading: boolean
  failed: boolean
  saving: boolean
  setConfigData: (next: EventPageConfig) => void
  retry: () => void
  savePatch: (
    patch: Partial<EventPageConfig>,
    successMsg?: string
  ) => Promise<EventPageConfig | null>
}

const EventPageConfigContext = createContext<EventPageConfigContextValue | null>(null)

export function EventPageConfigProvider({
  eventId,
  initialConfig = null,
  children,
}: {
  eventId: string
  initialConfig?: EventPageConfig | null
  children: ReactNode
}) {
  const [config, setConfig] = useState<EventPageConfig | null>(initialConfig)
  const [loading, setLoading] = useState(!initialConfig)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)
  const configRef = useRef<EventPageConfig | null>(initialConfig)
  configRef.current = config

  useEffect(() => {
    if (initialConfig && reloadTick === 0) {
      setConfig(initialConfig)
      setLoading(false)
      setFailed(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    fetch(`/api/admin/events/${eventId}/page-config`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (controller.signal.aborted) return
        if (!data?.config) throw new Error("Page settings unavailable")
        setConfig(data.config)
        setLoading(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      })
    return () => controller.abort()
  }, [eventId, initialConfig, reloadTick])

  const setConfigData = useCallback((next: EventPageConfig) => {
    configRef.current = next
    setConfig(next)
    setFailed(false)
    setLoading(false)
  }, [])

  const retry = useCallback(() => {
    setReloadTick((t) => t + 1)
  }, [])

  const savePatch = useCallback(
    async (
      patch: Partial<EventPageConfig>,
      successMsg = "Display setting saved"
    ): Promise<EventPageConfig | null> => {
      const current = configRef.current
      if (!current) return null
      const nextConfig: EventPageConfig = {
        ...current,
        ...patch,
        registration_cta: {
          ...current.registration_cta,
          ...(patch.registration_cta || {}),
        },
        external_link: {
          ...current.external_link,
          ...(patch.external_link || {}),
        },
        glimpses: patch.glimpses
          ? {
              ...current.glimpses,
              ...patch.glimpses,
              photos_card: {
                ...current.glimpses.photos_card,
                ...(patch.glimpses.photos_card || {}),
              },
            }
          : current.glimpses,
      }
      configRef.current = nextConfig
      setConfig(nextConfig)
      setSaving(true)
      try {
        const res = await fetch(`/api/admin/events/${eventId}/page-config`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ config: nextConfig }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok) throw new Error(data?.error || "Failed to save setting")
        if (!data?.config) throw new Error("Invalid server response")
        configRef.current = data.config
        setConfig(data.config)
        notifications.showSuccess({ description: successMsg })
        return data.config as EventPageConfig
      } catch (err) {
        // Revert optimistic update on failure
        configRef.current = current
        setConfig(current)
        notifications.showError({
          description: err instanceof Error ? err.message : "Failed to save setting",
        })
        return null
      } finally {
        setSaving(false)
      }
    },
    [eventId]
  )

  const value = useMemo<EventPageConfigContextValue>(
    () => ({ eventId, config, loading, failed, saving, setConfigData, retry, savePatch }),
    [eventId, config, loading, failed, saving, setConfigData, retry, savePatch]
  )

  return (
    <EventPageConfigContext.Provider value={value}>
      {children}
    </EventPageConfigContext.Provider>
  )
}

export function useOptionalEventPageConfig() {
  return useContext(EventPageConfigContext)
}
