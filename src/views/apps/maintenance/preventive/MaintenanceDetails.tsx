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
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'

import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PrintIcon from '@mui/icons-material/Print'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'

const API_BASE = 'http://localhost:5000'

const primaryColor = '#41a5a0'
const darkColor = '#368a85'
const lightBg = '#e8f5f4'

const statusLabel: Record<string, string> = {
  planifier: 'Planifiée',
  en_cours: 'En cours',
  terminée: 'Terminée',
  réalisée: 'Terminée',
}

type ChecklistItem = {
  id: number
  no: number
  description: string
  item_type: 'maintenance' | 'spare'
  checked: boolean
  notes?: string
}

type PreventiveMaintenanceDetail = {
  id: number
  code: string | null
  description: string
  serial_number: string
  lab_name: string
  lab_code: string
  machine_type: '1800' | '1200'
  status: string
  next_maintenance: string
  pdf_filename: string | null
  technician_name?: string | null
  technician_date?: string | null
  supervisor_name?: string | null
  supervisor_date?: string | null
  checklists: ChecklistItem[]
}

const PreventiveMaintenanceDetailPage = () => {
  const router = useRouter()
  const { lang: locale, id } = useParams() as { lang: string; id: string }

  const [maintenance, setMaintenance] = useState<PreventiveMaintenanceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchMaintenance = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`${API_BASE}/maintenances/${id}`)
        if (!res.ok) {
          if (res.status === 404) throw new Error('Maintenance non trouvée')
          throw new Error('Erreur lors du chargement')
        }
        const data: PreventiveMaintenanceDetail = await res.json()
        // Trier la checklist par numéro
        data.checklists.sort((a, b) => a.no - b.no)
        setMaintenance(data)
      } catch (err: any) {
        setError(err.message || 'Impossible de charger la maintenance')
      } finally {
        setLoading(false)
      }
    }

    if (id) fetchMaintenance()
  }, [id])

  const formatDate = (value?: string | null) => {
    if (!value) return '—'
    return new Date(value).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const maintenanceItems = maintenance?.checklists.filter(i => i.item_type === 'maintenance') || []
  const spareItems = maintenance?.checklists.filter(i => i.item_type === 'spare') || []

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress size={80} sx={{ color: primaryColor }} />
      </Box>
    )
  }

  if (error || !maintenance) {
    return (
      <Alert severity="error" sx={{ m: 5, maxWidth: 600, mx: 'auto' }}>
        <Typography variant="h6">{error || 'Maintenance introuvable'}</Typography>
      </Alert>
    )
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          .printable { padding: 40px !important; border: 6px solid #131414 !important; }
          .print-title { font-size: 32px !important; font-weight: 900 !important; }
          .print-subtitle { font-size: 24px !important; }
          .print-table th, .print-table td { border: 1px solid black !important; padding: 12px !important; }
        }
      `}</style>

      <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f5f7f7', minHeight: '100vh' }}>
        {/* Header */}
        <Paper elevation={4} className="no-print" sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}`, background: `linear-gradient(135deg, #ffffff 0%, ${lightBg} 100%)` }}>
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 8 }}>
              <Typography variant="h4" fontWeight={800}>
                Maintenance Préventive #{maintenance.id}
              </Typography>
              <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 1 }}>
                iFlash {maintenance.machine_type} • {maintenance.lab_name} ({maintenance.lab_code})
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
                    href={`${API_BASE}/uploads/${maintenance.pdf_filename}`}
                    target="_blank"
                    rel="noopener"
                    sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}
                  >
                    Voir le PDF
                  </Button>
                )}
                <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()} sx={{ bgcolor: primaryColor }}>
                  Imprimer
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </Paper>

        {/* Fiche imprimable */}
        <Paper elevation={12} className="printable" sx={{ border: '6px solid #131414', borderRadius: 5, bgcolor: 'white', overflow: 'hidden' }}>
          <Box sx={{ bgcolor: primaryColor, color: 'white', py: 6, textAlign: 'center' }}>
            <Typography className="print-title" variant="h3" fontWeight={900}>
              YHLO
            </Typography>
            <Typography className="print-subtitle" variant="h4" sx={{ mt: 2 }}>
              FICHE DE MAINTENANCE PRÉVENTIVE
            </Typography>
            <Typography variant="h6" sx={{ mt: 2 }}>
              iFlash {maintenance.machine_type} Analyzer
            </Typography>
          </Box>

          <Box sx={{ p: { xs: 4, md: 8 }, py: 6 }}>
            {/* Infos générales */}
            <Grid container spacing={4} sx={{ mb: 6 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography><strong>Laboratoire :</strong> {maintenance.lab_name} ({maintenance.lab_code})</Typography>
                <Typography><strong>Machine :</strong> {maintenance.description}</Typography>
                <Typography><strong>N° Série :</strong> {maintenance.serial_number}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography><strong>Date prévue :</strong> {formatDate(maintenance.next_maintenance)}</Typography>
                <Typography><strong>Statut :</strong> {statusLabel[maintenance.status] || maintenance.status}</Typography>
                <Typography><strong>Code :</strong> {maintenance.code || '—'}</Typography>
              </Grid>
            </Grid>

            {/* Checklist principale */}
            <Typography variant="h6" fontWeight="bold" sx={{ mb: 3, color: primaryColor }}>
              Checklist des opérations
            </Typography>
            <TableContainer component={Paper} elevation={3} sx={{ mb: 6 }}>
              <Table className="print-table">
                <TableHead>
                  <TableRow sx={{ bgcolor: lightBg }}>
                    <TableCell sx={{ fontWeight: 'bold', color: primaryColor }}>N°</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', color: primaryColor }}>Description</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold', color: primaryColor }}>OK</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', color: primaryColor }}>N°</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', color: primaryColor }}>Description</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold', color: primaryColor }}>OK</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {maintenanceItems.map((_, idx) =>
                    idx % 2 === 0 ? (
                      <TableRow key={idx}>
                        {[0, 1].map(offset => {
                          const item = maintenanceItems[idx + offset]
                          if (!item) return offset === 0 ? <TableCell colSpan={3} key="empty" /> : null
                          return (
                            <>
                              <TableCell align="center" sx={{ fontWeight: 'bold' }}>{item.no}</TableCell>
                              <TableCell>{item.description}</TableCell>
                              <TableCell align="center" sx={{ fontSize: '2rem', fontWeight: 'bold', color: item.checked ? 'green' : 'red' }}>
                                {item.checked ? '✓' : '✗'}
                              </TableCell>
                            </>
                          )
                        })}
                      </TableRow>
                    ) : null
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Pièces de rechange (seulement pour 1800) */}
            {maintenance.machine_type === '1800' && spareItems.length > 0 && (
              <>
                <Typography variant="h6" fontWeight="bold" sx={{ mb: 3, color: primaryColor }}>
                  Pièces de rechange changées
                </Typography>
                <TableContainer component={Paper} elevation={3}>
                  <Table className="print-table">
                    <TableHead>
                      <TableRow sx={{ bgcolor: lightBg }}>
                        <TableCell sx={{ fontWeight: 'bold', color: primaryColor }}>N°</TableCell>
                        <TableCell sx={{ fontWeight: 'bold', color: primaryColor }}>Description</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 'bold', color: primaryColor }}>Changée</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {spareItems.map(item => (
                        <TableRow key={item.id}>
                          <TableCell align="center" sx={{ fontWeight: 'bold' }}>{item.no}</TableCell>
                          <TableCell>{item.description}</TableCell>
                          <TableCell align="center" sx={{ fontSize: '2rem', fontWeight: 'bold', color: item.checked ? 'green' : 'red' }}>
                            {item.checked ? '✓' : '✗'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}

            {/* Signatures */}
            <Box sx={{ mt: 8, borderTop: '2px solid black', pt: 4 }}>
              <Grid container spacing={8}>
                <Grid size={6}>
                  <Typography sx={{ fontWeight: 'bold', mb: 4 }}>Technicien :</Typography>
                  <Typography>{maintenance.technician_name || '________________________'}</Typography>
                  <Typography sx={{ mt: 2 }}>Date : {maintenance.technician_date ? formatDate(maintenance.technician_date) : '____/____/______'}</Typography>
                </Grid>
                <Grid size={6}>
                  <Typography sx={{ fontWeight: 'bold', mb: 4 }}>Superviseur :</Typography>
                  <Typography>{maintenance.supervisor_name || '________________________'}</Typography>
                  <Typography sx={{ mt: 2 }}>Date : {maintenance.supervisor_date ? formatDate(maintenance.supervisor_date) : '____/____/______'}</Typography>
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Paper>
      </Box>
    </>
  )
}

export default PreventiveMaintenanceDetailPage