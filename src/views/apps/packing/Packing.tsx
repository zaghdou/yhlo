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
  Chip,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import InventoryIcon from '@mui/icons-material/Inventory'

import {
  getPackingLists,
  createPacking,
  updatePacking,
  deletePacking,
  PackingList as PackingType,
  PackingItem,
} from '@/services/api/packing'

const primaryColor = '#41a5a0'
const darkColor = '#368a85'

const PackingListPage = () => {
  const { data: session } = useSession()
  const userRole = (session?.user as any)?.role || 'user'
  const isAdmin = userRole === 'admin'

  const [packings, setPackings] = useState<PackingType[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editingPacking, setEditingPacking] = useState<PackingType | null>(null)

  const [form, setForm] = useState({
    invoice_no: '',
    bill_to: '',
    ship_to: '',
    contact_name: '',
    contact_phone: '',
    date: new Date().toISOString().split('T')[0],
    number_of_cartons: 1,
  })

  const [items, setItems] = useState<PackingItem[]>([
    { carton_no: 'No.1', product_no: '', description: '', specs: '', qty: 1, checked: true },
  ])

  const totalPackings = useMemo(() => packings.length, [packings])
  const totalItemsAll = useMemo(() => packings.reduce((sum, p) => sum + p.total_items, 0), [packings])

  const fetchPackings = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getPackingLists()
      setPackings(data)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur lors du chargement des packing lists')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPackings()
  }, [])

  const handleOpen = (packing?: PackingType) => {
    if (packing) {
      setEditingPacking(packing)
      setForm({
        invoice_no: packing.invoice_no,
        bill_to: packing.bill_to,
        ship_to: packing.ship_to,
        contact_name: packing.contact_name,
        contact_phone: packing.contact_phone,
        date: packing.date,
        number_of_cartons: packing.number_of_cartons,
      })
      setItems(packing.items.map(i => ({ ...i })))
    } else {
      setEditingPacking(null)
      setForm({
        invoice_no: '',
        bill_to: '',
        ship_to: '',
        contact_name: '',
        contact_phone: '',
        date: new Date().toISOString().split('T')[0],
        number_of_cartons: 1,
      })
      setItems([{ carton_no: 'No.1', product_no: '', description: '', specs: '', qty: 1, checked: true }])
    }
    setOpen(true)
  }

  const handleClose = () => {
    setOpen(false)
    setError(null)
    setEditingPacking(null)
    setForm({
      invoice_no: '',
      bill_to: '',
      ship_to: '',
      contact_name: '',
      contact_phone: '',
      date: new Date().toISOString().split('T')[0],
      number_of_cartons: 1,
    })
    setItems([{ carton_no: 'No.1', product_no: '', description: '', specs: '', qty: 1, checked: true }])
  }

  const addItemRow = () => {
    const nextCarton = `No.${items.length + 1}`
    setItems([...items, { carton_no: nextCarton, product_no: '', description: '', specs: '', qty: 1, checked: true }])
  }

  const removeItemRow = (index: number) => {
    if (items.length === 1) return
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof PackingItem, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    setItems(newItems)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (items.some(i => !i.product_no.trim() || !i.description.trim() || i.qty <= 0)) {
      setError('Tous les articles doivent avoir un numéro produit, une description et une quantité valide')
      return
    }

    if (!form.invoice_no.trim() || !form.bill_to.trim() || !form.contact_name.trim()) {
      setError('Les champs principaux sont obligatoires')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const payload = {
        invoice_no: form.invoice_no.trim(),
        bill_to: form.bill_to.trim(),
        ship_to: form.ship_to.trim(),
        contact_name: form.contact_name.trim(),
        contact_phone: form.contact_phone.trim(),
        number_of_cartons: Number(form.number_of_cartons),
        date: form.date,
        items: items.map(i => ({
          carton_no: i.carton_no,
          product_no: i.product_no.trim(),
          description: i.description.trim(),
          specs: i.specs?.trim() || null,
          qty: Number(i.qty),
          checked: i.checked,
        })),
      }

      if (editingPacking) {
        await updatePacking(editingPacking.id, payload)
        setSuccess('Packing list modifiée avec succès • Nouveau PDF généré')
      } else {
        await createPacking(payload)
        setSuccess('Packing list créée avec succès • PDF généré automatiquement')
      }

      await fetchPackings()
      handleClose()
      setTimeout(() => setSuccess(null), 6000)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur lors de l’enregistrement')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Supprimer cette packing list ? Le PDF sera également supprimé.')) return

    setLoading(true)
    try {
      await deletePacking(id)
      await fetchPackings()
      setSuccess('Packing list supprimée avec succès')
      setTimeout(() => setSuccess(null), 4000)
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur lors de la suppression')
    } finally {
      setLoading(false)
    }
  }

  // CORRECTION FINALE : Chemin correct pour ouvrir le PDF
  const openPdf = (filename: string) => {
    window.open(`/uploads/${filename}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f5f7f7', minHeight: '100vh' }}>
      {/* Header */}
      <Paper elevation={4} sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}`, background: 'linear-gradient(135deg, #ffffff 0%, #f8fffe 100%)' }}>
        <Grid container alignItems="center" justifyContent="space-between">
          <Grid>
            <Typography variant="h4" fontWeight={800}>Gestion des Packing Lists</Typography>
            <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 1 }}>
              Créez et gérez les bordereaux d’expédition YHLO • PDF généré automatiquement
            </Typography>
          </Grid>
          {isAdmin && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpen()}
              sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}
            >
              Nouvelle Packing List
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
              <Typography variant="h3" fontWeight={800} color={primaryColor}>{totalPackings}</Typography>
              <Typography variant="subtitle1">Packing Lists</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ border: `3px solid ${primaryColor}`, bgcolor: '#e8f5e9' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h3" fontWeight={800} color={primaryColor}>{totalItemsAll}</Typography>
              <Typography variant="subtitle1">Articles expédiés (total)</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Liste */}
      <Paper elevation={12} sx={{ borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ bgcolor: primaryColor, color: 'white', py: 3, px: 5 }}>
          <Typography variant="h5" fontWeight="bold">Packing Lists enregistrées</Typography>
        </Box>

        <Box sx={{ p: 4 }}>
          {loading && packings.length === 0 && (
            <Box textAlign="center" py={8}><CircularProgress sx={{ color: primaryColor }} /></Box>
          )}

          {!loading && packings.length === 0 && (
            <Box textAlign="center" py={8}>
              <InventoryIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">Aucune packing list enregistrée</Typography>
              {isAdmin && <Button onClick={() => handleOpen()} sx={{ mt: 2 }}>Créer la première</Button>}
            </Box>
          )}

          {packings.length > 0 && (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: primaryColor }}>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Facture</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Client</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Cartons</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Articles</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>PDF</TableCell>
                    {isAdmin && <TableCell align="right" sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {packings.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Chip label={p.invoice_no} color="primary" size="small" />
                      </TableCell>
                      <TableCell>{p.bill_to}</TableCell>
                      <TableCell>{new Date(p.date).toLocaleDateString('fr-FR')}</TableCell>
                      <TableCell>
                        <Chip label={`${p.number_of_cartons} CTNS`} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Chip label={p.total_items} color="success" />
                      </TableCell>
                      <TableCell>
                        {p.pdf_filename ? (
                          <Tooltip title="Ouvrir le PDF">
                            <IconButton onClick={() => openPdf(p.pdf_filename!)}>
                              <PictureAsPdfIcon color="error" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Typography color="text.secondary">Génération...</Typography>
                        )}
                      </TableCell>
                      {isAdmin && (
                        <TableCell align="right">
                          <Tooltip title="Modifier">
                            <IconButton onClick={() => handleOpen(p)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Supprimer">
                            <IconButton color="error" onClick={() => handleDelete(p.id)}>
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

      {/* Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle sx={{ bgcolor: primaryColor, color: 'white' }}>
            {editingPacking ? 'Modifier la Packing List' : 'Nouvelle Packing List'}
          </DialogTitle>
          <DialogContent dividers sx={{ py: 3 }}>
            {/* ... tout le reste du formulaire identique ... */}
            {/* (je garde le même que tu avais, il est parfait) */}
            {/* Tu peux copier-coller la partie DialogContent de ton code précédent */}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={loading}>Annuler</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : 'Enregistrer & Générer PDF'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  )
}

export default PackingListPage