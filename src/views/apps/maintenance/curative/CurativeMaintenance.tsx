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

import AddIcon from '@mui/icons-material/Add'
import VisibilityIcon from '@mui/icons-material/Visibility'
import DeleteIcon from '@mui/icons-material/Delete'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import HistoryIcon from '@mui/icons-material/History'

import {
  getCurativeMaintenances,
  getLabsOptions,
  getCurativeCategories,
  deleteCurativeMaintenance,
  type CurativeMaintenance,
  type LabOption
} from '@/services/api'

import { useUserPermissions } from '@/hooks/useUserPermissions'

const API_BASE = 'http://localhost:5000' // URL complète du backend

const primaryColor = '#41a5a0'
const darkColor = '#368a85'
const lightBg = '#e8f5f4'

const statusColor = {
  en_cours: 'info' as const,
  terminée: 'success' as const,
}

const statusLabel = {
  en_cours: 'En cours',
  terminée: 'Terminée',
}

const CurativeMaintenanceListPage = () => {
  const router = useRouter()
  const { lang: locale } = useParams() as { lang: string }

  const { isReadOnly, isAdmin, userLabId } = useUserPermissions()

  const [maintenances, setMaintenances] = useState<CurativeMaintenance[]>([])
  const [labs, setLabs] = useState<LabOption[]>([])
  const [categories, setCategories] = useState<{ value: string; label: string }[]>([])

  const [loading, setLoading] = useState(true)
  const [loadingLabs, setLoadingLabs] = useState(true)
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filterLab, setFilterLab] = useState<string>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')

  useEffect(() => {
    const fetchFilters = async () => {
      setLoadingLabs(true)
      setLoadingCategories(true)
      try {
        const [labsData, catsData] = await Promise.all([
          getLabsOptions(),
          getCurativeCategories()
        ])
        setLabs(labsData || [])
        setCategories(catsData?.categories || [])
      } catch (err) {
        setError('Impossible de charger les filtres')
      } finally {
        setLoadingLabs(false)
        setLoadingCategories(false)
      }
    }
    fetchFilters()
  }, [])

  const fetchMaintenances = async () => {
    setLoading(true)
    setError(null)
    try {
      let data = await getCurativeMaintenances()

      if (!isAdmin && userLabId) {
        data = data.filter((m: CurativeMaintenance) => m.lab_id === userLabId)
      }

      setMaintenances(data || [])
    } catch (err: any) {
      setError('Erreur lors du chargement des interventions')
      setMaintenances([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMaintenances()
  }, [isAdmin, userLabId])

  const filteredMaintenances = useMemo(() => {
    let filtered = maintenances

    if (isAdmin && filterLab !== 'all') {
      filtered = filtered.filter(m => String(m.lab_id) === filterLab)
    }

    if (isAdmin && filterCategory !== 'all') {
      filtered = filtered.filter(m => m.category === filterCategory)
    }

    return filtered
  }, [maintenances, filterLab, filterCategory, isAdmin])

  const summary = useMemo(() => {
    const total = maintenances.length
    const ongoing = maintenances.filter(m => m.status === 'en_cours').length
    const done = maintenances.filter(m => m.status === 'terminée').length
    return { total, ongoing, done }
  }, [maintenances])

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer définitivement cette intervention curative ?')) return
    try {
      await deleteCurativeMaintenance(id)
      await fetchMaintenances()
    } catch {
      setError('Erreur lors de la suppression')
    }
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('fr-FR')
  }

  const goToHistory = () => {
    const params = new URLSearchParams()
    if (userLabId) params.set('labId', String(userLabId))
    else if (isAdmin && filterLab !== 'all') params.set('labId', filterLab)
    router.push(`/${locale}/apps/maintenance/history${params.toString() ? '?' + params.toString() : ''}`)
  }

  const canSeeHistoryButton = isAdmin || userLabId

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f0fafa', minHeight: '100vh' }}>
      <Paper elevation={4} sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}`, background: `linear-gradient(135deg, #ffffff 0%, ${lightBg} 100%)` }}>
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="h4" fontWeight={800}>
              Maintenance Curative
              {isReadOnly && <Chip label="Mode consultation" color="info" size="small" sx={{ ml: 2 }} />}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 1 }}>
              Interventions correctives et réparations YHLO iFlash Analyzer
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }} display="flex" justifyContent="flex-end">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {canSeeHistoryButton && (
                <Button variant="outlined" size="large" startIcon={<HistoryIcon />} onClick={goToHistory} sx={{ borderColor: primaryColor, color: primaryColor }}>
                  Historique complet
                </Button>
              )}
              {!isReadOnly && (
                <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={() => router.push(`/${locale}/apps/maintenance/curative/new`)} sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}>
                  Nouvelle intervention
                </Button>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {isReadOnly && <Alert severity="info" sx={{ mb: 4 }}>Mode consultation uniquement – création et modification désactivées.</Alert>}
      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      <Grid container spacing={4} sx={{ mb: 5 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ border: `3px solid ${primaryColor}`, bgcolor: lightBg }}>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h3" fontWeight={800} color={primaryColor}>{summary.total}</Typography>
              <Typography variant="subtitle1">Total</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ border: '3px solid #2196f3', bgcolor: '#e3f2fd' }}>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h3" fontWeight={800} color="#2196f3">{summary.ongoing}</Typography>
              <Typography variant="subtitle1">En cours</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ border: '3px solid #4caf50', bgcolor: '#e8f5e9' }}>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h3" fontWeight={800} color="#4caf50">{summary.done}</Typography>
              <Typography variant="subtitle1">Terminées</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {isAdmin && (
        <Paper elevation={3} sx={{ p: 4, mb: 5, borderRadius: 4, border: `1px solid ${primaryColor}`, bgcolor: '#f8fffe' }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 3, color: primaryColor }}>Filtres</Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth disabled={loadingLabs}>
                <InputLabel>Laboratoire</InputLabel>
                <Select value={filterLab} onChange={e => setFilterLab(e.target.value)}>
                  <MenuItem value="all">Tous les laboratoires</MenuItem>
                  {labs.map(lab => <MenuItem key={lab.value} value={String(lab.value)}>{lab.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth disabled={loadingCategories}>
                <InputLabel>Catégorie</InputLabel>
                <Select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                  <MenuItem value="all">Toutes les catégories</MenuItem>
                  {categories.map(cat => <MenuItem key={cat.value} value={cat.value}>{cat.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Paper>
      )}

      <Paper elevation={12} sx={{ borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ bgcolor: primaryColor, color: 'white', py: 4, px: 6 }}>
          <Typography variant="h5" fontWeight="bold">Liste des interventions curatives</Typography>
        </Box>
        <Box sx={{ p: 5 }}>
          {loading && <Box textAlign="center" py={10}><CircularProgress size={60} sx={{ color: primaryColor }} /></Box>}
          {!loading && filteredMaintenances.length === 0 && (
            <Box textAlign="center" py={10}>
              <Typography variant="h6" color="text.secondary">Aucune intervention curative trouvée</Typography>
            </Box>
          )}
          {!loading && filteredMaintenances.length > 0 && (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: primaryColor }}>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Code</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>S/N</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Description</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Labo</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Type</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Catégorie</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Statut</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>PDF</TableCell>
                    <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredMaintenances.map(m => (
                    <TableRow key={m.id} hover>
                      <TableCell sx={{ fontWeight: 'bold' }}>{m.code || '—'}</TableCell>
                      <TableCell>{m.serial_number}</TableCell>
                      <TableCell sx={{ maxWidth: 350, whiteSpace: 'normal' }}>{m.description}</TableCell>
                      <TableCell>
                        <Box sx={{ bgcolor: lightBg, color: primaryColor, px: 2, py: 0.5, borderRadius: 2, fontWeight: 'bold' }}>
                          {m.lab}
                        </Box>
                      </TableCell>
                      <TableCell>{m.machine_type || 'iFlash'}</TableCell>
                      <TableCell>{categories.find(c => c.value === m.category)?.label || m.category}</TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <CalendarTodayIcon fontSize="small" />
                          <Typography>{formatDate(m.intervention_date)}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Chip label={statusLabel[m.status] || m.status} color={statusColor[m.status] || 'default'} />
                      </TableCell>
                      <TableCell>
                        {m.pdf_filename ? <Chip label="Oui" color="success" size="small" /> : '—'}
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Tooltip title="Voir les détails">
                            <IconButton onClick={() => router.push(`/${locale}/apps/maintenance/curative/${m.id}`)}>
                              <VisibilityIcon />
                            </IconButton>
                          </Tooltip>
                          {m.pdf_filename && (
                            <Tooltip title="Voir le PDF">
                              <IconButton
                                component="a"
                                href={`${API_BASE}/uploads/${m.pdf_filename}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <PictureAsPdfIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          {!isReadOnly && (
                            <Tooltip title="Supprimer">
                              <IconButton color="error" onClick={() => handleDelete(m.id)}>
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Paper>
    </Box>
  )
}

export default CurativeMaintenanceListPage