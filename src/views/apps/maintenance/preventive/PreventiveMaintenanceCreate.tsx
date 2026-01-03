'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid2'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'

import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import AddIcon from '@mui/icons-material/Add'
import PrintIcon from '@mui/icons-material/Print'

import { useUserPermissions } from '@/hooks/useUserPermissions'

const API_BASE = 'http://localhost:5000'

const primaryColor = '#41a5a0'

type Lab = { id: number; name: string; code: string }

type ChecklistItem = {
  id: number
  no: number
  description: string
  item_type: 'maintenance' | 'spare'
  checked: boolean
}

const PreventiveMaintenanceCreate = () => {
  const router = useRouter()
  const { lang: locale } = useParams() as { lang: string }
  const { isReadOnly } = useUserPermissions()

  const [labs, setLabs] = useState<Lab[]>([])
  const [loadingLabs, setLoadingLabs] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdId, setCreatedId] = useState<number | null>(null)
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])

  const [form, setForm] = useState({
    code: '',
    description: '',
    serial_number: '',
    lab_id: 0,
    machine_type: '1800' as '1800' | '1200',
    next_maintenance: '',
    pdf: undefined as File | undefined,
  })

  useEffect(() => {
    fetch(`${API_BASE}/labs`).then(r => r.json()).then(setLabs).catch(() => setError('Erreur chargement labs')).finally(() => setLoadingLabs(false))
  }, [])

  useEffect(() => {
    if (!createdId) return
    fetch(`${API_BASE}/maintenances/${createdId}`)
      .then(r => r.json())
      .then(data => {
        const items = (data.checklists || []).sort((a: any, b: any) => a.no - b.no)
        setChecklist(items)
      })
  }, [createdId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.lab_id || !form.description || !form.serial_number || !form.next_maintenance) {
      setError('Champs obligatoires manquants')
      return
    }

    setLoading(true)
    const fd = new FormData()
    fd.append('code', form.code.toUpperCase())
    fd.append('description', form.description)
    fd.append('serial_number', form.serial_number)
    fd.append('lab_id', String(form.lab_id))
    fd.append('machine_type', form.machine_type)
    fd.append('next_maintenance', form.next_maintenance)
    if (form.pdf) fd.append('pdf', form.pdf)

    try {
      const res = await fetch(`${API_BASE}/maintenances`, { method: 'POST', body: fd })
      if (!res.ok) throw new Error((await res.json()).error || 'Erreur')
      const { id } = await res.json()
      setCreatedId(id)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleCheck = async (itemId: number, current: boolean) => {
    const newChecked = !current
    setChecklist(prev => prev.map(i => i.id === itemId ? { ...i, checked: newChecked } : i))

    try {
      await fetch(`${API_BASE}/checklist/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checked: newChecked })
      })
    } catch {
      setError('Erreur sauvegarde')
      setChecklist(prev => prev.map(i => i.id === itemId ? { ...i, checked: current } : i))
    }
  }

  const maintenanceItems = checklist.filter(i => i.item_type === 'maintenance')
  const spareItems = checklist.filter(i => i.item_type === 'spare')

  return (
    <Box sx={{ p: 5, bgcolor: '#f5f7f7' }}>
      <Paper elevation={4} sx={{ p: 4, mb: 5 }}>
        <Grid container justifyContent="space-between" alignItems="center">
          <Typography variant="h4">
            {createdId ? `Maintenance #${createdId} créée` : 'Nouvelle Maintenance Préventive'}
          </Typography>
          <Stack direction="row" spacing={2}>
            <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => router.back()}>Retour</Button>
            {!createdId ? (
              <Button type="submit" form="form" variant="contained" disabled={loading} startIcon={loading ? <CircularProgress size={20} /> : <AddIcon />}>
                Créer
              </Button>
            ) : (
              <>
                <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>Imprimer</Button>
                <Button variant="contained" color="success" onClick={() => router.push(`/${locale}/apps/maintenance/preventive`)}>Terminer</Button>
              </>
            )}
          </Stack>
        </Grid>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}
      {createdId && <Alert severity="success" sx={{ mb: 4 }}>Maintenance créée avec succès ! Cochez les tâches réalisées.</Alert>}

      <Paper elevation={12} sx={{ p: 8, bgcolor: 'white', border: '6px solid #131414' }}>
        <Box sx={{ bgcolor: primaryColor, color: 'white', py: 5, textAlign: 'center', mb: 6 }}>
          <Typography variant="h3" fontWeight={900}>YHLO</Typography>
          <Typography variant="h5">FICHE DE MAINTENANCE PRÉVENTIVE</Typography>
        </Box>

        <Box component="form" id="form" onSubmit={handleSubmit}>
          <Grid container spacing={4}>
            <Grid size={4}><TextField label="Code" fullWidth value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} disabled={!!createdId} /></Grid>
            <Grid size={4}>
              <FormControl fullWidth disabled={loadingLabs || !!createdId}>
                <InputLabel>Laboratoire *</InputLabel>
                <Select value={form.lab_id} onChange={e => setForm({ ...form, lab_id: Number(e.target.value) })}>
                  {labs.map(l => <MenuItem key={l.id} value={l.id}>{l.name} ({l.code})</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={4}><TextField label="N° Série *" required fullWidth value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} disabled={!!createdId} /></Grid>

            <Grid size={6}>
              <TextField select label="Type *" fullWidth value={form.machine_type} onChange={e => setForm({ ...form, machine_type: e.target.value as any })} disabled={!!createdId}>
                <MenuItem value="1800">iFlash 1800</MenuItem>
                <MenuItem value="1200">iFlash 1200</MenuItem>
              </TextField>
            </Grid>
            <Grid size={6}><TextField type="date" label="Prochaine maintenance *" required fullWidth InputLabelProps={{ shrink: true }} value={form.next_maintenance} onChange={e => setForm({ ...form, next_maintenance: e.target.value })} disabled={!!createdId} /></Grid>

            <Grid size={12}><TextField label="Description *" required fullWidth multiline rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} disabled={!!createdId} /></Grid>

            <Grid size={12}>
              <Button component="label" variant="outlined" disabled={!!createdId}>
                {form.pdf ? form.pdf.name : 'Joindre PDF (optionnel)'}
                <input type="file" hidden accept="application/pdf" onChange={e => setForm({ ...form, pdf: e.target.files?.[0] })} />
              </Button>
            </Grid>
          </Grid>
        </Box>

        {checklist.length > 0 && (
          <>
            <Typography variant="h6" sx={{ mt: 8, mb: 3 }}>Checklist</Typography>
            <TableContainer component={Paper}>
              <Table>
                <TableHead><TableRow sx={{ bgcolor: primaryColor }}><TableCell sx={{ color: 'white' }}>N°</TableCell><TableCell sx={{ color: 'white' }}>Tâche</TableCell><TableCell sx={{ color: 'white' }} align="center">OK</TableCell></TableRow></TableHead>
                <TableBody>
                  {checklist.map(item => (
                    <TableRow key={item.id}>
                      <TableCell>{item.no}</TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell align="center">
                        <Box sx={{ width: 40, height: 40, border: item.checked ? 'none' : '3px solid black', bgcolor: item.checked ? primaryColor : 'transparent', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} onClick={() => toggleCheck(item.id, item.checked)}>
                          {item.checked && '✓'}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </Paper>
    </Box>
  )
}

export default PreventiveMaintenanceCreate