import { lazy, Suspense, useEffect } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { InviteLink, SignedInOnly, SignedOutOnly } from "@/app/route-guards"
import { AuthProvider, useAuth } from "@/features/auth"
import { docsBaseUrl } from "@/lib/docs-url"

const AuthSection = lazy(() =>
  import("@/features/auth/components/auth-section").then((module) => ({
    default: module.AuthSection,
  }))
)
const LandingPage = lazy(() =>
  import("@/app/landing-page").then((module) => ({
    default: module.LandingPage,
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
              <LandingPage />
            </SignedOutOnly>
          }
        />
        <Route
          path="/login"
          element={
            <SignedOutOnly>
              <AuthSection mode="login" />
            </SignedOutOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <SignedOutOnly>
              <AuthSection mode="register" />
            </SignedOutOnly>
          }
        />
        <Route path="/join/:code" element={<InviteLink />} />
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
