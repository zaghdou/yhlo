// src/config/api.ts

import axios from 'axios'

export const API_CONFIG = {
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  TIMEOUT: 30000, // 30s pour les uploads PDF
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
}

// User-ID par défaut pour le compte template (admin@materialize.com)
// Ce compte a l'ID '1' dans NextAuth et correspond à l'admin du backend Flask
const DEFAULT_ADMIN_USER_ID = process.env.NEXT_PUBLIC_ADMIN_USER_ID || '1'

export const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Fonction pour obtenir le User-ID à utiliser pour les requêtes API
 * Utilise l'ID de session NextAuth si disponible, sinon utilise le défaut
 */
export const getUserIdForApi = (): string => {
  // Pour le moment, on utilise toujours le User-ID par défaut (1)
  // qui correspond au compte template admin@materialize.com
  // Le backend Flask crée automatiquement cet admin si nécessaire
  return DEFAULT_ADMIN_USER_ID
}

// === Intercepteur de requête ===
apiClient.interceptors.request.use(
  (config) => {
    // Ne pas forcer Content-Type pour les FormData (uploads PDF)
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }

    // Injection automatique du User-ID si absent
    // Le compte template (admin@materialize.com) utilise toujours User-ID: 1
    // qui a tous les droits admin sur le backend Flask
    if (!config.headers['User-ID']) {
      config.headers['User-ID'] = getUserIdForApi()
    }

    // Log des requêtes en développement
    if (process.env.NODE_ENV === 'development') {
      console.log(`📤 ${config.method?.toUpperCase()} ${config.url}`, {
        baseURL: config.baseURL,
        headers: config.headers,
        data: config.data
      })
    }

    return config
  },
  (error) => Promise.reject(error)
)

// === Intercepteur de réponse avec messages clairs ===
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log détaillé uniquement en développement
    if (process.env.NODE_ENV === 'development' && error.config) {
      console.error('🚨 API Error:', {
        url: error.config.url,
        method: error.config.method?.toUpperCase(),
        baseURL: error.config.baseURL,
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      })
    }

    // Erreurs réseau / connexion
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return Promise.reject(new Error('La requête a expiré. Le serveur met trop de temps à répondre.'))
      }

      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        return Promise.reject(
          new Error(
            `Impossible de contacter le serveur backend.\n\n` +
            `URL: ${API_CONFIG.BASE_URL}\n\n` +
            `Vérifiez que :\n` +
            `• Le serveur Flask est lancé (python app.py)\n` +
            `• Flask tourne sur le port 5000\n` +
            `• Vous n'avez pas de bloqueur (firewall, antivirus)\n` +
            `• Essayez http://127.0.0.1:5000 au lieu de localhost`
          )
        )
      }

      return Promise.reject(new Error('Aucune réponse du serveur. Vérifiez votre connexion.'))
    }

    // Erreurs HTTP avec réponse
    const status = error.response.status
    const data = error.response.data

    switch (status) {
      case 401:
        return Promise.reject(new Error('Authentification requise. Vérifiez que l\'utilisateur admin existe.'))
      case 403:
        return Promise.reject(new Error('Accès refusé : vous n\'avez pas les droits administrateur.'))
      case 404:
        return Promise.reject(new Error(`Endpoint introuvable : ${error.config?.url}`))
      case 500:
        return Promise.reject(new Error('Erreur interne du serveur. Consultez les logs Flask.'))
      default:
        const serverMsg = data?.error || data?.message || error.response.statusText
        return Promise.reject(new Error(serverMsg || `Erreur HTTP ${status}`))
    }
  }
)

// === Fonction de test de connexion ===
export const testApiConnection = async (): Promise<{ success: boolean; message: string }> => {
  try {
    await apiClient.get('/health', { timeout: 5000 }) // /health est plus léger que /labs
    return { success: true, message: 'Connexion au backend réussie ✅' }
  } catch (err: any) {
    return {
      success: false,
      message: err.message || 'Échec de connexion au backend',
    }
  }
}