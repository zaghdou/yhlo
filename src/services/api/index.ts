// src/services/api/index.ts
// Point d'entrée centralisé pour tous les services API

export * from './labs'
export * from './maintenances'
export * from './checklist'
export * from './history'
export * from './users'

// Réexport du client API pour les cas d'usage avancés
export { apiClient, testApiConnection } from '@/config/api'
