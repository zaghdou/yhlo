'use client'

import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

import { getLabHistory, type LabHistoryResponse, type LabHistoryEntry } from '@/services/api/history'

const primaryColor = '#41a5a0'

const HistoryPage = () => {
  const router = useRouter()
  const { lang: locale } = useParams() as { lang: string }
  const searchParams = useSearchParams()

  const labIdFromQuery = searchParams.get('labId')

  const [history, setHistory] = useState<LabHistoryEntry[]>([])
  const [labName, setLabName] = useState<string>('Tous les laboratoires')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!labIdFromQuery) {
      setError('Veuillez sélectionner un laboratoire (via le filtre ou depuis votre profil).')
      setLoading(false)
      return
    }

    const fetchHistory = async () => {
      setLoading(true)
      setError(null)
      try {
        const data: LabHistoryResponse = await getLabHistory(Number(labIdFromQuery))
        setLabName(data.lab_name || `Laboratoire ${data.lab_code}`)
        const sorted = data.history.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )
        setHistory(sorted)
      } catch (err) {
        console.error(err)
        setError('Impossible de charger l\'historique du laboratoire.')
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [labIdFromQuery])

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f0fafa', minHeight: '100vh' }}>
      <Paper elevation={4} sx={{ p: 4, borderRadius: 4, border: `2px solid ${primaryColor}` }}>
        <Box display="flex" alignItems="center" gap={2} mb={4}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/${locale}/apps/maintenance/curative`)}
            variant="outlined"
            sx={{ borderColor: primaryColor, color: primaryColor }}
          >
            Retour
          </Button>
          <Typography variant="h4" fontWeight={800}>
            Historique complet – {labName}
          </Typography>
        </Box>

        {loading && (
          <Box textAlign="center" py={10}>
            <CircularProgress size={60} sx={{ color: primaryColor }} />
          </Box>
        )}

        {error && <Alert severity="warning" sx={{ mb: 4 }}>{error}</Alert>}

        {!loading && !error && history.length === 0 && (
          <Alert severity="info" sx={{ mb: 4 }}>
            Aucune intervention (préventive ou curative) trouvée pour ce laboratoire.
          </Alert>
        )}

        {!loading && !error && history.length > 0 && (
          <TableContainer component={Paper} elevation={6}>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: primaryColor }}>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Type</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>S/N</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Machine</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Action</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Détails</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Statut</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Prochaine maint.</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((entry, index) => (
                  <TableRow key={index} hover>
                    <TableCell>{formatDate(entry.timestamp)}</TableCell>
                    <TableCell>
                      <Chip
                        label={entry.type === 'préventive' ? 'Préventive' : 'Curative'}
                        color={entry.type === 'préventive' ? 'warning' : 'info'}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>{entry.serial_number}</TableCell>
                    <TableCell>iFlash {entry.machine_type}</TableCell>
                    <TableCell>{entry.action}</TableCell>
                    <TableCell sx={{ maxWidth: 350, whiteSpace: 'pre-wrap' }}>
                      {entry.details || '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={entry.status}
                        color={entry.status === 'terminée' ? 'success' : 'info'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{entry.next_maintenance}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  )
}

export default HistoryPage