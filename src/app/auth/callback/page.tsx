"use client"

import React, { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/hooks/use-auth"

function CallbackHandler() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { handleOAuthToken } = useAuth()

  const provider = searchParams.get("provider") === "google" ? "Google" : "GitHub"

  useEffect(() => {
    const error = searchParams.get("error")
    if (error) {
      toast.error(`${provider} sign-in failed. Please try again or use email.`)
      router.replace("/login")
      return
    }

    const token = searchParams.get("token")
    if (!token) {
      router.replace("/login")
      return
    }

    handleOAuthToken(token)
      .then(() => {
        toast.success(`Signed in with ${provider}!`)
        router.replace("/dashboard")
      })
      .catch(() => {
        toast.error(`${provider} sign-in failed. Please try again.`)
        router.replace("/login")
      })
  }, [searchParams, handleOAuthToken, router, provider])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">Signing you in with {provider}...</p>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Signing you in...</p>
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  )
}
