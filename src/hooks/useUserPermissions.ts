// src/hooks/useUserPermissions.ts
import { useSession } from 'next-auth/react'

export const useUserPermissions = () => {
  const { data: session } = useSession()

  const role = session?.user?.role as 'admin' | 'lab' | undefined
  const userLabId = session?.user?.labId as number | null

  const isAdmin = role === 'admin'
  const isLab = role === 'lab'
  const isReadOnly = isLab // Les utilisateurs lab sont en lecture seule

  return {
    isAdmin,
    isLab,
    isReadOnly,
    userLabId,
    canCreate: isAdmin,
    canEdit: isAdmin,
    canDelete: isAdmin,
    canFinish: isAdmin,
  }
}