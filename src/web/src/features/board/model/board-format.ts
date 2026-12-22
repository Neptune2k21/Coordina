export function userLabel(user: { name: string | null; email: string | null }) {
  return user.name ?? user.email ?? "Workspace member"
}
