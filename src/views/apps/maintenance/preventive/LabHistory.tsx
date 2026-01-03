// src/app/[lang]/(dashboard)/(private)/apps/maintenance/preventive/history-by-lab/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'

import {
  Box,
  Paper,
  Typography,
  Grid,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Chip
} from '@mui/material'
import VisibilityIcon from '@mui/icons-material/Visibility'
import PhoneIcon from '@mui/icons-material/Phone'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import BuildIcon from '@mui/icons-material/Build'

import { getLabs, getLabHistory, type Lab, type LabHistoryEntry } from '@/services/api'

const primaryColor = '#41a5a0'
const darkColor = '#368a85'
const lightBg = '#e8f5f4'

const typeIcon = {
  préventive: <CalendarMonthIcon fontSize="small" />,
  curative: <BuildIcon fontSize="small" />
}

const typeColor = {
  préventive: 'info',
  curative: 'warning'
}

const LabHistoryPage = () => {
  const router = useRouter()
  const { lang: locale } = useParams() as { lang: string }

  const [labs, setLabs] = useState<Lab[]>([])
  const [selectedLabId, setSelectedLabId] = useState<number | ''>('')
  const [history, setHistory] = useState<LabHistoryEntry[]>([])
  const [labInfo, setLabInfo] = useState<{ name: string; code: string } | null>(null)

  const [loadingLabs, setLoadingLabs] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchLabs = async () => {
      setLoadingLabs(true)
      setError(null)
      try {
        const data = await getLabs()
        setLabs(data)
      } catch (err: any) {
        setError('Impossible de charger les laboratoires')
      } finally {
        setLoadingLabs(false)
      }
    }
    fetchLabs()
  }, [])

  const handleSelectLab = async (labId: number) => {
    setSelectedLabId(labId)
    setHistory([])
    setLabInfo(null)
    setLoadingHistory(true)
    setError(null)

    try {
      const data = await getLabHistory(labId)
      setHistory(data.history)
      setLabInfo({ name: data.lab_name, code: data.lab_code })
    } catch (err: any) {
      setError('Erreur lors du chargement de l’historique')
    } finally {
      setLoadingHistory(false)
    }
  }

  const formatDate = (timestamp: string) => {
    const d = new Date(timestamp)
    return `${d.toLocaleDateString('fr-FR')} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  }

  const handleViewDetails = (maintenanceId: number, type: 'préventive' | 'curative') => {
    if (type === 'préventive') {
      router.push(`/${locale}/apps/maintenance/preventive/${maintenanceId}`)
    } else {
      router.push(`/${locale}/apps/maintenance/curative/${maintenanceId}`)
    }
  }

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f5f7f7', minHeight: '100vh' }}>
      <Paper
        elevation={4}
        sx={{
          p: 4,
          mb: 5,
          borderRadius: 4,
          border: `2px solid ${primaryColor}`,
          background: `linear-gradient(135deg, #ffffff 0%, ${lightBg} 100%)`
        }}
      >
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 8 }}>
            <Typography variant="h4" fontWeight={800}>
              Historique complet par laboratoire
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 1 }}>
              Toutes les maintenances préventives et curatives effectuées
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth disabled={loadingLabs}>
              <InputLabel>Laboratoire</InputLabel>
              <Select
                value={selectedLabId}
                label="Laboratoire"
                onChange={(e) => handleSelectLab(Number(e.target.value))}
              >
                <MenuItem value="" disabled>
                  Sélectionnez un laboratoire
                </MenuItem>
                {labs.map((lab) => (
                  <MenuItem key={lab.id} value={lab.id}>
                    {lab.name} ({lab.code}) {lab.phone && <PhoneIcon fontSize="small" sx={{ ml: 1, verticalAlign: 'middle' }} />}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      {labInfo && (
        <Paper elevation={3} sx={{ p: 3, mb: 4, borderRadius: 4, bgcolor: lightBg }}>
          <Typography variant="h6" fontWeight="bold" color={primaryColor}>
            {labInfo.name} ({labInfo.code})
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {history.length} événement{history.length > 1 ? 's' : ''} au total
          </Typography>
        </Paper>
      )}

      <Paper elevation={12} sx={{ borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ bgcolor: primaryColor, color: 'white', py: 4, px: 6 }}>
          <Typography variant="h5" fontWeight="bold">Chronologie des interventions</Typography>
        </Box>

        <Box sx={{ p: 5 }}>
          {loadingHistory && (
            <Box textAlign="center" py={10}>
              <CircularProgress size={60} sx={{ color: primaryColor }} />
            </Box>
          )}

          {!loadingHistory && history.length === 0 && (
            <Box textAlign="center" py={10}>
              <Typography variant="h6" color="text.secondary">
                {selectedLabId ? 'Aucune intervention enregistrée' : 'Sélectionnez un laboratoire'}
              </Typography>
            </Box>
          )}

          {history.length > 0 && (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: primaryColor }}>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Type</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>ID</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>S/N</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Action</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Prochaine</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Statut</TableCell>
                    <TableCell align="center" sx={{ color: 'white', fontWeight: 'bold' }}>Détails</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map((item) => (
                    <TableRow
                      key={`${item.type}-${item.maintenance_id}`}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => handleViewDetails(item.maintenance_id, item.type as 'préventive' | 'curative')}
                    >
                      <TableCell>{formatDate(item.timestamp)}</TableCell>
                      <TableCell>
                        <Chip
                          icon={typeIcon[item.type]}
                          label={item.type === 'préventive' ? 'Préventive' : 'Curative'}
                          color={typeColor[item.type]}
                          size="small"
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>#{item.maintenance_id}</TableCell>
                      <TableCell>{item.serial_number}</TableCell>
                      <TableCell>{item.action}</TableCell>
                      <TableCell>{item.next_maintenance === 'N/A' ? '—' : item.next_maintenance}</TableCell>
                      <TableCell>
                        <Chip label={item.status} color="default" size="small" />
                      </TableCell>
                      <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="Voir les détails">
                          <IconButton
                            onClick={() => handleViewDetails(item.maintenance_id, item.type as 'préventive' | 'curative')}
                            sx={{ color: primaryColor }}
                          >
                            <VisibilityIcon />
                          </IconButton>
                        </Tooltip>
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

export default LabHistoryPage