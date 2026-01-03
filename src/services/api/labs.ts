// src/services/api/labs.ts

import { apiClient } from '@/config/api'

export type Lab = {
  id: number
  name: string
  code: string
  day: string
  date: string // YYYY-MM-DD
  phone: string | null
}

export type LabOption = {
  value: number
  label: string
}

export type CreateLabData = {
  name: string
  code: string
  day: string
  date: string
  phone?: string | null
}

export type UpdateLabData = Partial<{
  name: string
  day: string
  date: string
  phone: string | null
}>

/**
 * GET /labs → Liste complète
 */
export const getLabs = async (): Promise<Lab[]> => {
  const response = await apiClient.get<Lab[]>('/labs')
  return response.data
}

/**
 * GET /labs/options → Pour les selects
 */
export const getLabsOptions = async (): Promise<LabOption[]> => {
  const response = await apiClient.get<LabOption[]>('/labs/options')
  return response.data
}

/**
 * POST /labs → Création
 */
export const createLab = async (data: CreateLabData): Promise<Lab> => {
  const response = await apiClient.post<Lab>('/labs', data)
  return response.data
}

/**
 * PUT /labs/:id → Mise à jour
 */
export const updateLab = async (
  labId: number,
  data: UpdateLabData
): Promise<{ message: string; lab?: Lab }> => {
  const response = await apiClient.put<{ message: string; lab?: Lab }>(
    `/labs/${labId}`,
    data
  )
  return response.data
}

/**
 * DELETE /labs/:id → Suppression
 */
export const deleteLab = async (labId: number): Promise<{ message: string }> => {
  const response = await apiClient.delete<{ message: string }>(`/labs/${labId}`)
  return response.data
}