'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid2'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Chip from '@mui/material/Chip'

import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'

import {
  getCurativeById,
  getCurativePdfUrl,
  type CurativeMaintenanceDetail
} from '@/services/api'

const primaryColor = '#41a5a0'
const lightBg = '#e8f5f4'

const statusLabel: Record<string, string> = {
  en_cours: 'En cours',
  terminée: 'Terminée',
}

const categoryLabel: Record<string, string> = {
  electronique: 'Électronique',
  electricite: 'Électricité',
  informatique: 'Informatique',
  mecanique: 'Mécanique',
  hydraulique: 'Hydraulique',
  autre: 'Autre',
}

const curativedetailsPage = () => {
  const router = useRouter()
  const { lang: locale, id } = useParams()

  const [maintenance, setMaintenance] = useState<CurativeMaintenanceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const m = await getCurativeById(Number(id))
        setMaintenance(m)
      } catch (err) {
        setError('Erreur lors du chargement')
      } finally {
        setLoading(false)
      }
    }
    if (id) fetchData()
  }, [id])

  const formatDate = (value?: string | null) => value ? new Date(value).toLocaleDateString('fr-FR') : '—'
  const formatDateTime = (value?: string | null) => value ? new Date(value).toLocaleString('fr-FR') : '—'

  const durationMinutes = maintenance?.start_time && maintenance?.end_time
    ? Math.round((new Date(maintenance.end_time).getTime() - new Date(maintenance.start_time).getTime()) / 60000)
    : null

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}><CircularProgress /></Box>
  if (error || !maintenance) return <Alert severity="error">{error || 'Maintenance curative introuvable'}</Alert>

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f5f7f7', minHeight: '100vh' }}>
      <Paper elevation={4} sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}`, background: `linear-gradient(135deg, #ffffff 0%, ${lightBg} 100%)` }}>
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 8 }}>
            <Typography variant="h4" fontWeight={800}>
              Détails Intervention #{maintenance.id}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              iFlash {maintenance.machine_type} – Maintenance Curative
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }} display="flex" justifyContent="flex-end">
            <Stack direction="row" spacing={2}>
              <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => router.back()}>
                Retour
              </Button>
              {maintenance.pdf_filename && (
                <Button
                  variant="contained"
                  startIcon={<PictureAsPdfIcon />}
                  component="a"
                  href={getCurativePdfUrl(maintenance.pdf_filename)}
                  target="_blank"
                >
                  PDF Joint
                </Button>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      <Paper elevation={6} sx={{ mb: 5, p: 4 }}>
        <Grid container spacing={3}>
          <Grid size={12}>
            <Typography variant="body1" sx={{ p: 2, bgcolor: '#fafafa', borderRadius: 2 }}>
              <strong>Description / Problème signalé :</strong><br />
              {maintenance.description}
            </Typography>
          </Grid>

          <Grid size={6}><Typography><strong>Labo:</strong> {maintenance.lab_name} ({maintenance.lab_code})</Typography></Grid>
          <Grid size={6}><Typography><strong>S/N:</strong> {maintenance.serial_number}</Typography></Grid>

          <Grid size={6}>
            <Typography>
              <strong>Catégorie:</strong>{' '}
              <Chip label={categoryLabel[maintenance.category] || maintenance.category} color="primary" />
            </Typography>
          </Grid>
          <Grid size={6}>
            <Typography>
              <strong>Statut:</strong>{' '}
              <Chip label={statusLabel[maintenance.status] || maintenance.status} color={maintenance.status === 'terminée' ? 'success' : 'warning'} />
            </Typography>
          </Grid>

          <Grid size={6}><Typography><strong>Date d'intervention:</strong> {formatDate(maintenance.intervention_date)}</Typography></Grid>
          <Grid size={6}><Typography><strong>Technicien:</strong> {maintenance.technician_name || '—'}</Typography></Grid>

          <Grid size={6}><Typography><strong>Début:</strong> {formatDateTime(maintenance.start_time)}</Typography></Grid>
          <Grid size={6}><Typography><strong>Fin:</strong> {formatDateTime(maintenance.end_time)}</Typography></Grid>

          {durationMinutes !== null && (
            <Grid size={12}>
              <Typography variant="h6" color="primary">
                Durée de l'intervention : {durationMinutes} minute{durationMinutes > 1 ? 's' : ''}
              </Typography>
            </Grid>
          )}

          {(maintenance.details || '') !== '' && (
            <Grid size={12}>
              <Typography variant="subtitle1" gutterBottom>
                <strong>Détails {categoryLabel[maintenance.category]} :</strong>
              </Typography>
              <Typography variant="body1" sx={{ p: 2, bgcolor: '#fafafa', borderRadius: 2, whiteSpace: 'pre-wrap' }}>
                {maintenance.details}
              </Typography>
            </Grid>
          )}
        </Grid>
      </Paper>
    </Box>
  )
}

export default curativedetailsPage