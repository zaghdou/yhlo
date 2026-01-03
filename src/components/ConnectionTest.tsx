'use client'

import { useState } from 'react'
import { Button, Alert, Box, Typography, CircularProgress, Paper } from '@mui/material'
import { apiClient, API_CONFIG } from '@/config/api'

const ConnectionTest = () => {
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  const testConnection = async () => {
    setTesting(true)
    setResult(null)

    try {
      // Test 1: Vérifier l'URL de base
      console.log('URL de base configurée:', API_CONFIG.BASE_URL)
      
      // Test 2: Essayer de se connecter
      const response = await apiClient.get('/labs', { timeout: 5000 })
      setResult({
        success: true,
        message: `✅ Connexion réussie! Le backend répond correctement. (${response.data?.length || 0} labos trouvés)`
      })
    } catch (error: any) {
      const errorCode = error?.code || 'UNKNOWN'
      const errorMessage = error?.message || 'Erreur inconnue'
      
      let diagnostic = `❌ Échec de la connexion (${errorCode})\n\n`
      diagnostic += `URL testée: ${API_CONFIG.BASE_URL}/labs\n\n`
      
      if (errorCode === 'ECONNREFUSED' || errorCode === 'ERR_CONNECTION_REFUSED') {
        diagnostic += `Le serveur refuse la connexion. Vérifiez:\n`
        diagnostic += `1. Flask est démarré: python app.py\n`
        diagnostic += `2. Flask écoute sur le port 5000\n`
        diagnostic += `3. Essayez dans votre navigateur: ${API_CONFIG.BASE_URL}/labs\n`
      } else if (errorCode === 'ERR_NETWORK') {
        diagnostic += `Erreur réseau. Vérifiez:\n`
        diagnostic += `1. CORS est configuré dans Flask\n`
        diagnostic += `2. Flask-CORS est installé: pip install flask-cors\n`
        diagnostic += `3. Dans app.py: from flask_cors import CORS puis CORS(app)\n`
      } else if (error?.response) {
        diagnostic += `Le serveur répond mais avec une erreur:\n`
        diagnostic += `Status: ${error.response.status}\n`
        diagnostic += `Message: ${error.response.data?.error || errorMessage}\n`
      } else {
        diagnostic += `Message d'erreur: ${errorMessage}\n`
      }
      
      setResult({
        success: false,
        message: diagnostic
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant='h6' gutterBottom>
        Test de connexion au backend
      </Typography>
      <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
        URL configurée: <strong>{API_CONFIG.BASE_URL}</strong>
      </Typography>
      
      <Button
        variant='contained'
        onClick={testConnection}
        disabled={testing}
        startIcon={testing ? <CircularProgress size={16} /> : null}
        sx={{ mb: 2 }}
      >
        {testing ? 'Test en cours...' : 'Tester la connexion'}
      </Button>

      {result && (
        <Alert severity={result.success ? 'success' : 'error'} sx={{ mt: 2 }}>
          <Typography component='pre' sx={{ whiteSpace: 'pre-wrap', fontSize: '0.875rem', m: 0 }}>
            {result.message}
          </Typography>
        </Alert>
      )}
    </Paper>
  )
}

export default ConnectionTest

