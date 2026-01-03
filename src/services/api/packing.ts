// src/services/api/packing.ts

import { apiClient } from '@/config/api'

export type PackingItem = {
  id?: number
  carton_no: string
  product_no: string
  description: string
  specs?: string | null
  qty: number
  checked: boolean
}

export type PackingList = {
  id: number
  invoice_no: string
  bill_to: string
  ship_to: string
  contact_name: string
  contact_phone: string
  date: string // YYYY-MM-DD
  total_items: number
  number_of_cartons: number
  pdf_filename?: string | null
  items: PackingItem[]
}

export type CreatePackingData = {
  invoice_no: string
  bill_to: string
  ship_to: string
  contact_name: string
  contact_phone: string
  number_of_cartons: number
  date?: string
  items: Omit<PackingItem, 'id'>[]
}

export type UpdatePackingData = Partial<CreatePackingData>

/**
 * GET /packing → Liste
 */
export const getPackingLists = async (): Promise<PackingList[]> => {
  const response = await apiClient.get<PackingList[]>('/packing')
  return response.data
}

/**
 * GET /packing/:id → Détail complet
 */
export const getPackingById = async (id: number): Promise<PackingList> => {
  const response = await apiClient.get<PackingList>(`/packing/${id}`)
  return response.data
}

/**
 * POST /packing → Création
 */
export const createPacking = async (data: CreatePackingData): Promise<{ id: number; message: string; pdf_generated: boolean }> => {
  const response = await apiClient.post('/packing', data)
  return response.data
}

/**
 * PUT /packing/:id → Mise à jour
 */
export const updatePacking = async (id: number, data: UpdatePackingData): Promise<{ message: string; pdf_regenerated: boolean }> => {
  const response = await apiClient.put(`/packing/${id}`, data)
  return response.data
}

/**
 * DELETE /packing/:id → Suppression
 */
export const deletePacking = async (id: number): Promise<{ message: string }> => {
  const response = await apiClient.delete(`/packing/${id}`)
  return response.data
}