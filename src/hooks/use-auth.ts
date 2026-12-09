"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"

interface User {
  id: string
  name: string
  email: string
  avatar?: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("cp_token") : null
    if (!token) {
      setLoading(false)
      return
    }
    api.me()
      .then((data) => setUser(data))
      .catch(() => localStorage.removeItem("cp_token"))
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.login({ email, password })
    localStorage.setItem("cp_token", data.token)
    setUser(data.user)
  }, [])

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const data = await api.signup({ name, email, password })
    localStorage.setItem("cp_token", data.token)
    setUser(data.user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem("cp_token")
    setUser(null)
  }, [])

  // GitHub OAuth (additive — login/signup/logout above unchanged)
  const loginWithGithub = useCallback(() => {
    window.location.href = api.getGithubAuthUrl()
  }, [])

  const loginWithGoogle = useCallback(() => {
    window.location.href = api.getGoogleAuthUrl()
  }, [])

  const handleOAuthToken = useCallback(async (token: string) => {
    localStorage.setItem("cp_token", token)
    const data = await api.me()
    setUser(data)
  }, [])

  return {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    signup,
    logout,
    loginWithGithub,
    loginWithGoogle,
    handleOAuthToken,
  }
}
