'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  InputAdornment,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import PhoneIcon from '@mui/icons-material/Phone'

import { getLabs, createLab, updateLab, deleteLab } from '@/services/api/labs'

const primaryColor = '#41a5a0'
const darkColor = '#368a85'

const LabList = () => {
  const { data: session } = useSession()
  const userRole = (session?.user as any)?.role || 'user'
  const isAdmin = userRole === 'admin'

  const [labs, setLabs] = useState<Lab[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editingLab, setEditingLab] = useState<Lab | null>(null)

  const [form, setForm] = useState({
    name: '',
    code: '',
    day: '',
    date: '',
    phone: '',
  })

  const totalLabs = useMemo(() => labs.length, [labs])

  const fetchLabs = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getLabs()
      setLabs(data)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur lors du chargement des laboratoires')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLabs()
  }, [])

  const handleOpen = (lab?: Lab) => {
    if (lab) {
      setEditingLab(lab)
      setForm({
        name: lab.name,
        code: lab.code,
        day: lab.day,
        date: lab.date,
        phone: lab.phone || '',
      })
    } else {
      setEditingLab(null)
      setForm({ name: '', code: '', day: '', date: '', phone: '' })
    }
    setOpen(true)
  }

  const handleClose = () => {
    setOpen(false)
    setError(null)
    setEditingLab(null)
    setForm({ name: '', code: '', day: '', date: '', phone: '' })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.name.trim() || !form.code.trim() || !form.day.trim() || !form.date) {
      setError('Tous les champs obligatoires doivent être remplis')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        day: form.day.trim(),
        date: form.date,
        phone: form.phone.trim() || null,
      }

      if (editingLab) {
        // Ne pas envoyer le code en modification
        const { code, ...updatePayload } = payload
        await updateLab(editingLab.id, updatePayload)
        setSuccess('Laboratoire modifié avec succès')
      } else {
        await createLab(payload)
        setSuccess('Laboratoire créé avec succès')
      }

      await fetchLabs()
      handleClose()
      setTimeout(() => setSuccess(null), 5000)
    } catch (err: any) {
      let msg = err?.response?.data?.error || 'Erreur lors de l’enregistrement'

      if (msg.includes('Code déjà utilisé')) {
        msg = 'Ce code est déjà utilisé par un autre laboratoire'
      } else if (msg.includes('Champs manquants')) {
        msg = 'Veuillez remplir tous les champs obligatoires'
      }

      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce laboratoire ?\n\nToutes les maintenances associées seront également supprimées.')) {
      return
    }

    setLoading(true)
    setError(null)
    try {
      await deleteLab(id)
      await fetchLabs()
      setSuccess('Laboratoire supprimé avec succès')
      setTimeout(() => setSuccess(null), 4000)
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Erreur lors de la suppression'
      if (msg.includes('maintenances')) {
        setError('Impossible de supprimer : ce laboratoire a des maintenances associées.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f5f7f7', minHeight: '100vh' }}>
      {/* Header */}
      <Paper elevation={4} sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}`, background: 'linear-gradient(135deg, #ffffff 0%, #f8fffe 100%)' }}>
        <Grid container alignItems="center" justifyContent="space-between">
          <Grid>
            <Typography variant="h4" fontWeight={800}>Gestion des Laboratoires</Typography>
            <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 1 }}>
              Ajoutez, modifiez ou supprimez les laboratoires YHLO • Notifications WhatsApp automatiques
            </Typography>
          </Grid>
          {isAdmin && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpen()}
              sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}
            >
              Ajouter un labo
            </Button>
          )}
        </Grid>
      </Paper>

      {/* Messages */}
      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 3 }}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess(null)} sx={{ mb: 3 }}>{success}</Alert>}

      {/* Résumé */}
      <Grid container spacing={3} mb={5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ border: `3px solid ${primaryColor}`, bgcolor: '#e0f2f1' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h3" fontWeight={800} color={primaryColor}>{totalLabs}</Typography>
              <Typography variant="subtitle1">Laboratoires enregistrés</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Liste des laboratoires */}
      <Paper elevation={12} sx={{ borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ bgcolor: primaryColor, color: 'white', py: 3, px: 5 }}>
          <Typography variant="h5" fontWeight="bold">Liste des laboratoires</Typography>
        </Box>

        <Box sx={{ p: 4 }}>
          {loading && labs.length === 0 && (
            <Box textAlign="center" py={8}><CircularProgress sx={{ color: primaryColor }} /></Box>
          )}

          {!loading && labs.length === 0 && (
            <Box textAlign="center" py={8}>
              <Typography variant="h6" color="text.secondary">Aucun laboratoire enregistré</Typography>
              {isAdmin && <Button onClick={() => handleOpen()} sx={{ mt: 2 }}>Ajouter le premier</Button>}
            </Box>
          )}

          {labs.length > 0 && (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: primaryColor }}>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Nom</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Code</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Jour</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date référence</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>WhatsApp</TableCell>
                    {isAdmin && <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {labs.map((lab) => (
                    <TableRow key={lab.id} hover>
                      <TableCell>{lab.name}</TableCell>
                      <TableCell>
                        <Box sx={{ bgcolor: '#d0edeb', color: primaryColor, px: 2, py: 0.5, borderRadius: 2, fontWeight: 'bold' }}>
                          {lab.code}
                        </Box>
                      </TableCell>
                      <TableCell>{lab.day}</TableCell>
                      <TableCell>{new Date(lab.date).toLocaleDateString('fr-FR')}</TableCell>
                      <TableCell>
                        {lab.phone ? (
                          <Tooltip title="Notifications WhatsApp activées">
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PhoneIcon fontSize="small" color="success" />
                              <Typography variant="body2">{lab.phone}</Typography>
                            </Box>
                          </Tooltip>
                        ) : (
                          <Typography color="text.secondary" variant="body2">Non configuré</Typography>
                        )}
                      </TableCell>
                      {isAdmin && (
                        <TableCell align="right">
                          <Tooltip title="Modifier">
                            <IconButton onClick={() => handleOpen(lab)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Supprimer">
                            <IconButton color="error" onClick={() => handleDelete(lab.id)}>
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Paper>

      {/* Dialog Création / Édition */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle sx={{ bgcolor: primaryColor, color: 'white' }}>
            {editingLab ? 'Modifier le laboratoire' : 'Nouveau laboratoire'}
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={3} sx={{ pt: 2 }}>
              <TextField
                label="Nom du laboratoire"
                fullWidth
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={loading}
              />
              <TextField
                label="Code unique"
                fullWidth
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                helperText="Ex: LAB01, S101 (impossible à modifier après création)"
                disabled={!!editingLab || loading}
              />
              <TextField
                label="Jour de maintenance"
                fullWidth
                required
                value={form.day}
                onChange={(e) => setForm({ ...form, day: e.target.value })}
                placeholder="Ex: Lundi"
                disabled={loading}
              />
              <TextField
                type="date"
                label="Date de référence"
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                disabled={loading}
              />
              <TextField
                label="Numéro WhatsApp (notifications)"
                fullWidth
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+33612345678"
                helperText="Format international obligatoire (ex: +33...)"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PhoneIcon />
                    </InputAdornment>
                  ),
                }}
                disabled={loading}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={loading}>Annuler</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : 'Enregistrer'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  )
}

export default LabList