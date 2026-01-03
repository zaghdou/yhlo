// src/services/api/users.ts
// Service API pour la gestion des utilisateurs

import { apiClient } from '@/config/api'

export type User = {
  id: number
  username: string
  is_admin: boolean
}

export type CreateUserData = {
  username: string
  is_admin?: boolean
}

/**
 * Crée un utilisateur
 * Nécessite les droits admin (User-ID header requis)
 */
export const createUser = async (data: CreateUserData): Promise<User> => {
  const response = await apiClient.post<User>('/users', data)
  return response.data
}

/**
 * Crée l'utilisateur admin par défaut
 * Ne nécessite pas de droits admin (endpoint public)
 */
export const createDefaultAdmin = async (): Promise<{ id: number; username: string }> => {
  const response = await apiClient.post<{ id: number; username: string }>('/users/create-admin')
  return response.data
}
