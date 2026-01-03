// src/services/api/history.ts
// Service API dédié à la gestion de l'historique des maintenances (préventives et curatives)

import { apiClient } from '@/config/api'

// =======================================
// Types pour l'historique détaillé d'une maintenance spécifique
// =======================================

/**
 * Élément d'historique pour une maintenance individuelle
 * Utilisé par :
 * - /maintenances/:id/history (préventive – à implémenter si besoin)
 * - /curative/:id/history (curative – déjà existante)
 */
export type HistoryItem = {
  action: string
  details?: string
  date: string // Format ISO (ex: "2025-04-05T10:30:00Z")
}

// =======================================
// Types pour l'historique global par laboratoire
// Retourné par la route Flask : GET /labs/:lab_id/history
// =======================================

export type MaintenanceType = 'préventive' | 'curative'

export type LabHistoryEntry = {
  maintenance_id: number
  serial_number: string
  machine_type: string
  action: string
  details: string
  timestamp: string // Format ISO
  next_maintenance: string // "N/A" pour les curatives
  status: string
  type: MaintenanceType // ← Champ essentiel pour différencier les deux types
}

export type LabHistoryResponse = {
  lab_name: string
  lab_code: string
  history: LabHistoryEntry[]
}

// =======================================
// Fonctions API
// =======================================

/**
 * Récupère l'historique complet (préventif + curatif) d'un laboratoire
 * Route Flask : GET /labs/:lab_id/history
 */
export const getLabHistory = async (labId: number): Promise<LabHistoryResponse> => {
  const response = await apiClient.get<LabHistoryResponse>(`/labs/${labId}/history`)
  return response.data
}

/**
 * Récupère l'historique détaillé d'une maintenance curative spécifique
 * Route Flask : GET /curative/:id/history
 */
export const getCurativeMaintenanceHistory = async (maintenanceId: number): Promise<HistoryItem[]> => {
  const response = await apiClient.get<HistoryItem[]>(`/curative/${maintenanceId}/history`)
  return response.data
}

/**
 * (Optionnel – à implémenter côté Flask si tu veux l'équivalent pour les préventives)
 * Récupère l'historique détaillé d'une maintenance préventive spécifique
 * Route Flask : GET /maintenances/:id/history
 */
export const getPreventiveMaintenanceHistory = async (maintenanceId: number): Promise<HistoryItem[]> => {
  const response = await apiClient.get<HistoryItem[]>(`/maintenances/${maintenanceId}/history`)
  return response.data
}