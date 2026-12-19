import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import type { FieldValues, Path, UseFormReturn } from "react-hook-form"
import { useForm } from "react-hook-form"

import { SettingsSection } from "@/components/layout/settings-section"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { changePassword, updateProfile } from "@/features/auth/auth-api"
import { useAuth } from "@/features/auth/auth-context"
import {
  passwordChangeSchema,
  profileSchema,
} from "@/features/auth/auth-schemas"
import { AuthTextField } from "@/features/auth/components/auth-text-field"
import { ApiError } from "@/lib/api"

type ProfileValues = { name: string }

type PasswordValues = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

const emptyPasswords: PasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
}

export function ProfilePage() {
  const { session } = useAuth()

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <header className="flex items-center gap-4">
        <Avatar name={session?.user.name ?? "?"} size="lg" decorative />
        <div className="grid min-w-0 gap-0.5">
          <p className="text-label text-muted">Profile</p>
          <h1 className="truncate font-display text-title-1">
            {session?.user.name}
          </h1>
          <p className="truncate text-body text-ink-2">{session?.user.email}</p>
        </div>
      </header>

      <NameSection />
      <PasswordSection />
    </div>
  )
}

function NameSection() {
  const { session, setUser } = useAuth()
  const [saved, setSaved] = useState(false)
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: session?.user.name ?? "" },
    mode: "onTouched",
  })

  async function save(values: ProfileValues) {
    if (!session) {
      return
    }

    setSaved(false)

    try {
      const user = await updateProfile(session.accessToken, values)
      setUser(user)
      form.reset({ name: user.name })
      setSaved(true)
    } catch (error) {
      showApiError(form, error)
    }
  }

  return (
    <SettingsSection
      title="Name"
      description="How your teammates see you on boards, cards and comments."
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => void form.handleSubmit(save)(event)}
        noValidate
      >
        <FieldGroup>
          <AuthTextField
            control={form.control}
            name="name"
            label="Full name"
            placeholder="Maya Chen"
            autoComplete="name"
          />
        </FieldGroup>
        <FormFooter
          form={form}
          isSubmitting={form.formState.isSubmitting}
          canSubmit={form.formState.isDirty}
          label="Save name"
          success={saved ? "Name saved." : null}
        />
      </form>
    </SettingsSection>
  )
}

function PasswordSection() {
  const { session } = useAuth()
  const [changed, setChanged] = useState(false)
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: emptyPasswords,
    mode: "onTouched",
  })

  async function save(values: PasswordValues) {
    if (!session) {
      return
    }

    setChanged(false)

    try {
      await changePassword(session.accessToken, {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      form.reset(emptyPasswords)
      setChanged(true)
    } catch (error) {
      showApiError(form, error)
    }
  }

  return (
    <SettingsSection
      title="Password"
      description="Changing it signs you out everywhere else. This browser stays signed in."
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => void form.handleSubmit(save)(event)}
        noValidate
      >
        <FieldGroup>
          <AuthTextField
            control={form.control}
            name="currentPassword"
            label="Current password"
            type="password"
            placeholder="Your current password"
            autoComplete="current-password"
          />
          <AuthTextField
            control={form.control}
            name="newPassword"
            label="New password"
            type="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
          />
          <AuthTextField
            control={form.control}
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            placeholder="The new password again"
            autoComplete="new-password"
          />
        </FieldGroup>
        <FormFooter
          form={form}
          isSubmitting={form.formState.isSubmitting}
          canSubmit
          label="Change password"
          success={
            changed ? "Password changed. Other sessions are signed out." : null
          }
        />
      </form>
    </SettingsSection>
  )
}

function FormFooter<T extends FieldValues>({
  canSubmit,
  form,
  isSubmitting,
  label,
  success,
}: {
  canSubmit: boolean
  form: UseFormReturn<T>
  isSubmitting: boolean
  label: string
  success: string | null
}) {
  const rootError = form.formState.errors.root?.message

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="submit"
        variant="primary"
        loading={isSubmitting}
        disabled={!canSubmit}
      >
        {label}
      </Button>
      {rootError ? <FieldError>{rootError}</FieldError> : null}
      {success ? (
        <p role="status" className="text-caption text-muted">
          {success}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Puts the API's field errors on their fields. The API names fields like its
 * C# properties (CurrentPassword), the form like the JSON (currentPassword).
 */
function showApiError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown
) {
  if (!(error instanceof ApiError)) {
    form.setError("root", { message: "We could not reach Coordina right now." })
    return
  }

  const fields = Object.entries(error.errors ?? {}).filter(([field]) =>
    Object.hasOwn(form.formState.defaultValues ?? {}, camelCase(field))
  )

  fields.forEach(([field, messages]) =>
    form.setError(camelCase(field) as Path<T>, { message: messages[0] })
  )

  if (fields.length === 0) {
    form.setError("root", { message: error.message })
  }
}

function camelCase(field: string) {
  return field.charAt(0).toLowerCase() + field.slice(1)
}
