'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'

import AddIcon from '@mui/icons-material/Add'
import VisibilityIcon from '@mui/icons-material/Visibility'
import DeleteIcon from '@mui/icons-material/Delete'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import HistoryIcon from '@mui/icons-material/History'

import { useUserPermissions } from '@/hooks/useUserPermissions'

const API_BASE = 'http://localhost:5000'

const primaryColor = '#41a5a0'
const darkColor = '#368a85'
const lightBg = '#e8f5f4'

const statusColor = {
  planifier: 'warning',
  en_cours: 'info',
  terminée: 'success',
  réalisée: 'success',
} as const

const statusLabel = {
  planifier: 'Planifiée',
  en_cours: 'En cours',
  terminée: 'Terminée',
  réalisée: 'Terminée',
}

type PreventiveMaintenance = {
  id: number
  code: string | null
  description: string
  serial_number: string
  lab: string
  lab_id: number
  machine_type: string
  status: string
  next_maintenance: string
  pdf_filename: string | null
}

type LabOption = {
  value: number
  label: string
}

const PreventiveMaintenanceListPage = () => {
  const router = useRouter()
  const { lang: locale } = useParams() as { lang: string }

  const { isReadOnly, isAdmin, userLabId } = useUserPermissions()

  const [maintenances, setMaintenances] = useState<PreventiveMaintenance[]>([])
  const [labs, setLabs] = useState<LabOption[]>([])

  const [loading, setLoading] = useState(true)
  const [loadingLabs, setLoadingLabs] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filterLab, setFilterLab] = useState<string>('all')

  // Upload PDF Dialog
  const [uploadOpen, setUploadOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState<string | null>(null)

  useEffect(() => {
    const fetchLabs = async () => {
      setLoadingLabs(true)
      try {
        const res = await fetch(`${API_BASE}/labs/options`)
        const data = await res.json()
        setLabs(data || [])
      } catch {
        setError('Impossible de charger les laboratoires')
      } finally {
        setLoadingLabs(false)
      }
    }
    fetchLabs()
  }, [])

  const fetchMaintenances = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/maintenances`)
      const data = await res.json()
      let filtered = data

      if (!isAdmin && userLabId) {
        filtered = filtered.filter((m: PreventiveMaintenance) => m.lab_id === userLabId)
      }

      setMaintenances(filtered)
    } catch {
      setError('Erreur lors du chargement des maintenances')
      setMaintenances([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMaintenances()
  }, [isAdmin, userLabId])

  const filteredMaintenances = useMemo(() => {
    if (!isAdmin) return maintenances
    if (filterLab === 'all') return maintenances
    return maintenances.filter(m => String(m.lab_id) === filterLab)
  }, [maintenances, filterLab, isAdmin])

  const summary = useMemo(() => {
    const total = maintenances.length
    const planned = maintenances.filter(m => m.status === 'planifier').length
    const ongoing = maintenances.filter(m => m.status === 'en_cours').length
    const done = maintenances.filter(m => ['terminée', 'réalisée'].includes(m.status)).length
    return { total, planned, ongoing, done }
  }, [maintenances])

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer cette maintenance ?')) return
    try {
      await fetch(`${API_BASE}/maintenances/${id}`, { method: 'DELETE' })
      fetchMaintenances()
    } catch {
      setError('Erreur suppression')
    }
  }

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('fr-FR')

  const openUpload = (id: number) => {
    setSelectedId(id)
    setPdfFile(null)
    setUploadMsg(null)
    setUploadOpen(true)
  }

  const handleUpload = async () => {
    if (!selectedId || !pdfFile) return
    setUploading(true)
    const formData = new FormData()
    formData.append('pdf', pdfFile)

    try {
      const res = await fetch(`${API_BASE}/maintenances/${selectedId}`, {
        method: 'PUT',
        body: formData,
      })
      if (!res.ok) throw new Error()
      setUploadMsg('PDF uploadé avec succès !')
      fetchMaintenances()
      setTimeout(() => setUploadOpen(false), 1500)
    } catch {
      setUploadMsg('Erreur lors de l\'upload')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f0fafa', minHeight: '100vh' }}>
      {/* Header */}
      <Paper elevation={4} sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}` }}>
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="h4" fontWeight={800}>Maintenance Préventive</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Planification et suivi des maintenances YHLO iFlash
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }} textAlign="right">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="flex-end">
              <Button variant="outlined" startIcon={<HistoryIcon />} onClick={() => router.push(`/${locale}/apps/maintenance/preventive/history-by-lab`)}>
                Historique par labo
              </Button>
              {!isReadOnly && (
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => router.push(`/${locale}/apps/maintenance/preventive/new`)} sx={{ bgcolor: primaryColor }}>
                  Nouvelle maintenance
                </Button>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      {/* Stats */}
      <Grid container spacing={4} sx={{ mb: 5 }}>
        <Grid size={{ xs: 12, sm: 3 }}><Card sx={{ border: `3px solid ${primaryColor}` }}><CardContent sx={{ textAlign: 'center' }}><Typography variant="h3" color={primaryColor}>{summary.total}</Typography><Typography>Total</Typography></CardContent></Card></Grid>
        <Grid size={{ xs: 12, sm: 3 }}><Card sx={{ border: '3px solid #ff9800' }}><CardContent sx={{ textAlign: 'center' }}><Typography variant="h3" color="#ff9800">{summary.planned}</Typography><Typography>Planifiées</Typography></CardContent></Card></Grid>
        <Grid size={{ xs: 12, sm: 3 }}><Card sx={{ border: '3px solid #2196f3' }}><CardContent sx={{ textAlign: 'center' }}><Typography variant="h3" color="#2196f3">{summary.ongoing}</Typography><Typography>En cours</Typography></CardContent></Card></Grid>
        <Grid size={{ xs: 12, sm: 3 }}><Card sx={{ border: '3px solid #4caf50' }}><CardContent sx={{ textAlign: 'center' }}><Typography variant="h3" color="#4caf50">{summary.done}</Typography><Typography>Terminées</Typography></CardContent></Card></Grid>
      </Grid>

      {/* Filtre admin */}
      {isAdmin && (
        <Paper sx={{ p: 4, mb: 5 }}>
          <FormControl fullWidth>
            <InputLabel>Laboratoire</InputLabel>
            <Select value={filterLab} onChange={e => setFilterLab(e.target.value)}>
              <MenuItem value="all">Tous</MenuItem>
              {labs.map(l => <MenuItem key={l.value} value={String(l.value)}>{l.label}</MenuItem>)}
            </Select>
          </FormControl>
        </Paper>
      )}

      {/* Tableau */}
      <Paper elevation={12}>
        <Box sx={{ bgcolor: primaryColor, color: 'white', p: 4 }}>
          <Typography variant="h5" fontWeight="bold">Liste des maintenances</Typography>
        </Box>
        <Box sx={{ p: 5 }}>
          {loading ? <CircularProgress /> : filteredMaintenances.length === 0 ? <Typography textAlign="center">Aucune maintenance</Typography> : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: primaryColor }}>
                    <TableCell sx={{ color: 'white' }}>Code</TableCell>
                    <TableCell sx={{ color: 'white' }}>S/N</TableCell>
                    <TableCell sx={{ color: 'white' }}>Description</TableCell>
                    <TableCell sx={{ color: 'white' }}>Labo</TableCell>
                    <TableCell sx={{ color: 'white' }}>Type</TableCell>
                    <TableCell sx={{ color: 'white' }}>Date</TableCell>
                    <TableCell sx={{ color: 'white' }}>Statut</TableCell>
                    <TableCell sx={{ color: 'white' }}>PDF</TableCell>
                    <TableCell sx={{ color: 'white' }} align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredMaintenances.map(m => (
                    <TableRow key={m.id}>
                      <TableCell>{m.code || '—'}</TableCell>
                      <TableCell>{m.serial_number}</TableCell>
                      <TableCell>{m.description}</TableCell>
                      <TableCell><Chip label={m.lab} sx={{ bgcolor: lightBg }} /></TableCell>
                      <TableCell>iFlash {m.machine_type}</TableCell>
                      <TableCell><CalendarTodayIcon fontSize="small" /> {formatDate(m.next_maintenance)}</TableCell>
                      <TableCell><Chip label={statusLabel[m.status as keyof typeof statusLabel] || m.status} color={statusColor[m.status as keyof typeof statusColor] || 'default'} /></TableCell>
                      <TableCell>{m.pdf_filename ? <Chip label="Oui" color="success" /> : 'Non'}</TableCell>
                      <TableCell align="right">
                        <IconButton onClick={() => router.push(`/${locale}/apps/maintenance/preventive/${m.id}`)}><VisibilityIcon /></IconButton>
                        {m.pdf_filename && <IconButton href={`${API_BASE}/uploads/${m.pdf_filename}`} target="_blank"><PictureAsPdfIcon /></IconButton>}
                        {!isReadOnly && (
                          <>
                            {!m.pdf_filename && <IconButton onClick={() => openUpload(m.id)}><UploadFileIcon /></IconButton>}
                            <IconButton color="error" onClick={() => handleDelete(m.id)}><DeleteIcon /></IconButton>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Paper>

      {/* Dialog Upload PDF */}
      <Dialog open={uploadOpen} onClose={() => !uploading && setUploadOpen(false)}>
        <DialogTitle>Uploader PDF pour la maintenance #{selectedId}</DialogTitle>
        <DialogContent>
          <Button component="label" variant="contained" startIcon={<UploadFileIcon />}>
            Choisir PDF
            <input type="file" hidden accept="application/pdf" onChange={e => setPdfFile(e.target.files?.[0] || null)} />
          </Button>
          {pdfFile && <Typography sx={{ mt: 2 }}>Fichier : {pdfFile.name}</Typography>}
          {uploadMsg && <Alert severity={uploadMsg.includes('succès') ? 'success' : 'error'} sx={{ mt: 2 }}>{uploadMsg}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)} disabled={uploading}>Annuler</Button>
          <Button onClick={handleUpload} variant="contained" disabled={!pdfFile || uploading}>
            {uploading ? 'Upload...' : 'Uploader'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default PreventiveMaintenanceListPage