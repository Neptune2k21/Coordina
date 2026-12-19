// An invite link opened while signed out waits here until the visitor has
// an account, then the app joins the workspace with it.
const key = "coordina.pending-invite"

export function rememberInvite(code: string) {
  try {
    sessionStorage.setItem(key, code)
  } catch {
    // Without storage the visitor opens the link again once signed in.
  }
}

export function pendingInvite() {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function forgetInvite() {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Nothing was stored.
  }
}

/** Where an invite link sends a signed-in person. */
export function joinPath(code: string) {
  return `/app/join/${encodeURIComponent(code)}`
}

/** The link to send to the person being invited. */
export function inviteLink(code: string) {
  return `${window.location.origin}/join/${encodeURIComponent(code)}`
}
