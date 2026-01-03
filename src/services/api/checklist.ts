// src/services/api/checklist.ts
// Service API pour la gestion des checklists de maintenance

import { apiClient } from '@/config/api'

export type ChecklistItem = {
  id: number
  item_type: 'maintenance' | 'spare'
  no: number
  description: string
  checked: boolean
  notes?: string | null
}

export type UpdateChecklistItemData = {
  checked?: boolean
  notes?: string
}

/**
 * Récupère la checklist complète d'une maintenance
 */
export const getChecklist = async (maintenanceId: number): Promise<ChecklistItem[]> => {
  const response = await apiClient.get<ChecklistItem[]>(`/maintenances/${maintenanceId}/checklist`)
  return response.data
}

/**
 * Met à jour un item de checklist
 * NOTE: Authentification désactivée pour les tests CRUD
 */
export const updateChecklistItem = async (
  itemId: number,
  data: UpdateChecklistItemData
): Promise<{ message: string }> => {
  const response = await apiClient.put<{ message: string }>(`/checklist/${itemId}`, data)
  return response.data
}

/**
 * Met à jour plusieurs items de checklist en une seule requête
 * (Fonction utilitaire qui fait plusieurs appels)
 */
export const updateChecklistItems = async (
  updates: Array<{ itemId: number; data: UpdateChecklistItemData }>
): Promise<void> => {
  await Promise.all(updates.map(({ itemId, data }) => updateChecklistItem(itemId, data)))
}
