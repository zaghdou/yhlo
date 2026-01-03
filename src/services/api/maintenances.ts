// src/services/api.ts

import { apiClient } from '@/config/api'

/* ==================== LABS ==================== */

export type Lab = {
  id: number
  name: string
  code: string
  day: string
  date: string
}

export type LabOption = {
  value: number
  label: string
}

/**
 * Liste complète des laboratoires
 */
export const getLabs = async (): Promise<Lab[]> => {
  const response = await apiClient.get<Lab[]>('/labs')
  return response.data
}

/**
 * Liste pour select (utilisé dans filtres et formulaires)
 */
export const getLabsOptions = async (): Promise<LabOption[]> => {
  const response = await apiClient.get<LabOption[]>('/labs/options')
  return response.data
}

/* ==================== MAINTENANCE PRÉVENTIVE ==================== */

export type MaintenanceStatus = 'planifier' | 'en_cours' | 'terminée'

export type PreventiveMaintenance = {
  id: number
  code?: string | null
  description: string
  serial_number: string
  lab: string
  lab_id: number
  machine_type: '1800' | '1200'
  status: MaintenanceStatus
  next_maintenance: string
  pdf_filename?: string | null
  technician_name?: string | null
  technician_date?: string | null
  supervisor_name?: string | null
  supervisor_date?: string | null
}

export type PreventiveMaintenanceDetail = PreventiveMaintenance & {
  lab_name: string
  lab_code: string
}

export type CreatePreventiveData = {
  code?: string
  description: string
  serial_number: string
  lab_id: number
  machine_type: '1800' | '1200'
  next_maintenance: string
  pdf?: File
}

export type UpdatePreventiveData = Partial<CreatePreventiveData>

export const getMaintenances = async (labId?: number): Promise<PreventiveMaintenance[]> => {
  const params = labId ? { lab_id: labId } : {}
  const response = await apiClient.get<PreventiveMaintenance[]>('/maintenances', { params })
  return response.data
}

export const getMaintenanceById = async (id: number): Promise<PreventiveMaintenanceDetail> => {
  const response = await apiClient.get<PreventiveMaintenanceDetail>(`/maintenances/${id}`)
  return response.data
}

export const createMaintenance = async (data: CreatePreventiveData): Promise<{ id: number }> => {
  const formData = new FormData()
  if (data.code) formData.append('code', data.code)
  formData.append('description', data.description)
  formData.append('serial_number', data.serial_number)
  formData.append('lab_id', data.lab_id.toString())
  formData.append('machine_type', data.machine_type)
  formData.append('next_maintenance', data.next_maintenance)
  if (data.pdf) formData.append('pdf', data.pdf)

  const response = await apiClient.post<{ id: number }>('/maintenances', formData)
  return response.data
}

export const updateMaintenance = async (id: number, data: UpdatePreventiveData): Promise<void> => {
  const formData = new FormData()
  if (data.code !== undefined) formData.append('code', data.code || '')
  if (data.description) formData.append('description', data.description)
  if (data.serial_number) formData.append('serial_number', data.serial_number)
  if (data.lab_id) formData.append('lab_id', data.lab_id.toString())
  if (data.machine_type) formData.append('machine_type', data.machine_type)
  if (data.next_maintenance) formData.append('next_maintenance', data.next_maintenance)
  if (data.pdf) formData.append('pdf', data.pdf)

  await apiClient.put(`/maintenances/${id}`, formData)
}

export const deleteMaintenance = async (id: number): Promise<void> => {
  await apiClient.delete(`/maintenances/${id}`)
}

export const getMaintenancePdfUrl = (filename: string): string => {
  const base = apiClient.defaults.baseURL?.replace(/\/$/, '') || 'http://localhost:5000'
  return `${base}/uploads/${filename}`
}

/* ==================== MAINTENANCE CURATIVE ==================== */

export type CurativeMaintenanceStatus = 'en_cours' | 'terminée'

export type CurativeMaintenance = {
  id: number
  code?: string | null
  description: string
  serial_number: string
  lab: string
  lab_id: number
  machine_type: string
  category: string
  details: string
  intervention_date?: string | null
  start_time: string
  end_time?: string | null
  duration_minutes?: number | null
  status: CurativeMaintenanceStatus
  technician_name?: string | null
  pdf_filename?: string | null
  created_at: string
}

export type CurativeMaintenanceDetail = CurativeMaintenance & {
  lab_name: string
  lab_code: string
}

export type CurativeCategory = {
  value: string
  label: string
}

export type CreateCurativeData = {
  code?: string
  description: string
  serial_number: string
  lab_id: number
  machine_type: string
  category: string
  details?: string
  intervention_date?: string
  pdf?: File
}

export type UpdateCurativeData = Partial<CreateCurativeData>

export type HistoryItem = {
  action: string
  details?: string
  date: string
}

export const getCurativeMaintenances = async (labId?: number, category?: string): Promise<CurativeMaintenance[]> => {
  const params: Record<string, any> = {}
  if (labId) params.lab_id = labId
  if (category) params.category = category

  const response = await apiClient.get<CurativeMaintenance[]>('/curative', { params })
  return response.data
}

export const getCurativeById = async (id: number): Promise<CurativeMaintenanceDetail> => {
  const response = await apiClient.get<CurativeMaintenanceDetail>(`/curative/${id}`)
  return response.data
}

export const getCurativeHistory = async (id: number): Promise<HistoryItem[]> => {
  const response = await apiClient.get<HistoryItem[]>(`/curative/${id}/history`)
  return response.data
}

export const getCurativeCategories = async (): Promise<CurativeCategory[]> => {
  const response = await apiClient.get<{ categories: CurativeCategory[] }>('/curative/categories')
  return response.data.categories
}

export const createCurativeMaintenance = async (data: CreateCurativeData): Promise<{ id: number }> => {
  const formData = new FormData()

  if (data.code) formData.append('code', data.code.trim().toUpperCase())
  formData.append('description', data.description.trim())
  formData.append('serial_number', data.serial_number.trim())

  // Protection contre lab_id undefined ou 0
  if (!data.lab_id || data.lab_id === 0) {
    throw new Error('Laboratoire obligatoire')
  }
  formData.append('lab_id', String(data.lab_id))

  formData.append('machine_type', data.machine_type.trim() || 'iFlash')
  formData.append('category', data.category.toLowerCase())

  // Toujours envoyer details, même vide
  formData.append('details', data.details?.trim() || '')

  if (data.intervention_date) {
    formData.append('intervention_date', data.intervention_date)
  }
  if (data.pdf) {
    formData.append('pdf', data.pdf)
  }

  const response = await apiClient.post<{ id: number }>('/curative', formData)
  return response.data
}
export const updateCurativeMaintenance = async (id: number, data: UpdateCurativeData): Promise<void> => {
  const formData = new FormData()
  if (data.code !== undefined) formData.append('code', data.code || '')
  if (data.description) formData.append('description', data.description)
  if (data.serial_number) formData.append('serial_number', data.serial_number)
  if (data.lab_id) formData.append('lab_id', data.lab_id.toString())
  if (data.machine_type) formData.append('machine_type', data.machine_type)
  if (data.category) formData.append('category', data.category)
  if (data.details) formData.append('details', data.details)
  if (data.intervention_date) formData.append('intervention_date', data.intervention_date)
  if (data.pdf) formData.append('pdf', data.pdf)

  await apiClient.put(`/curative/${id}`, formData)
}

export const finishCurativeMaintenance = async (id: number): Promise<void> => {
  await apiClient.post(`/curative/${id}/finish`)
}

export const deleteCurativeMaintenance = async (id: number): Promise<void> => {
  await apiClient.delete(`/curative/${id}`)
}

export const getCurativePdfUrl = (filename: string): string => {
  const base = apiClient.defaults.baseURL?.replace(/\/$/, '') || 'http://localhost:5000'
  return `${base}/uploads/${filename}`
}