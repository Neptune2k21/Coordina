import { lazy, Suspense, useEffect } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { SignedInOnly, SignedOutOnly } from "@/app/route-guards"
import { Header } from "@/components/layout/header"
import { Hero } from "@/components/sections/hero"
import { AuthProvider, useAuth } from "@/features/auth"
import { docsBaseUrl } from "@/lib/docs-url"

const AuthSection = lazy(() =>
  import("@/features/auth/components/auth-section").then((module) => ({
    default: module.AuthSection,
  }))
)
const WorkspaceApp = lazy(() =>
  import("@/app/workspace-app").then((module) => ({
    default: module.WorkspaceApp,
  }))
)

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}

function AppRoutes() {
  const { isLoading } = useAuth()

  if (isLoading) {
    return <Blank />
  }

  return (
    <Suspense fallback={<Blank />}>
      <Routes>
        <Route
          path="/"
          element={
            <SignedOutOnly>
              <Header />
              <Hero />
            </SignedOutOnly>
          }
        />
        <Route
          path="/login"
          element={
            <SignedOutOnly>
              <AuthSection />
            </SignedOutOnly>
          }
        />
        <Route path="/docs" element={<DocsRedirect />} />
        <Route
          path="/app/*"
          element={
            <SignedInOnly>
              <WorkspaceApp />
            </SignedInOnly>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

function Blank() {
  return <div className="min-h-svh bg-bg" />
}

function DocsRedirect() {
  useEffect(() => {
    window.location.replace(docsBaseUrl)
  }, [])

  return <Blank />
}

export default App
