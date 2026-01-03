'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid2'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'

import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import AddIcon from '@mui/icons-material/Add'
import PrintIcon from '@mui/icons-material/Print'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'

import { getLabs, getCurativeCategories, createCurativeMaintenance } from '@/services/api/maintenances'
import { useUserPermissions } from '@/hooks/useUserPermissions'

type Lab = {
  id: number
  name: string
  code: string
  day: string
  date: string
  phone?: string
}

type CurativeCategory = {
  value: string
  label: string
}

const DEFAULT_CATEGORIES: CurativeCategory[] = [
  { value: 'electronique', label: 'Électronique' },
  { value: 'electrique', label: 'Électrique' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'mecanique', label: 'Mécanique' },
  { value: 'hydraulique', label: 'Hydraulique' },
  { value: 'autre', label: 'Autre' },
]

const primaryColor = '#41a5a0'
const darkColor = '#368a85'
const lightBg = '#e8f5f4'

const CurativeMaintenanceCreate = () => {
  const router = useRouter()
  const { lang: locale } = useParams() as { lang: string }

  const { isReadOnly } = useUserPermissions()

  if (isReadOnly) {
    return (
      <Box sx={{ p: 8, textAlign: 'center' }}>
        <Alert severity="warning">
          <Typography variant="h6">Accès refusé</Typography>
          <Typography sx={{ mt: 1 }}>Vous n'avez pas les droits pour créer une intervention.</Typography>
          <Button variant="contained" startIcon={<ArrowBackIcon />} onClick={() => router.back()} sx={{ mt: 3 }}>
            Retour
          </Button>
        </Alert>
      </Box>
    )
  }

  const [labs, setLabs] = useState<Lab[]>([])
  const [categories, setCategories] = useState<CurativeCategory[]>(DEFAULT_CATEGORIES)
  const [loading, setLoading] = useState(false)
  const [loadingLabs, setLoadingLabs] = useState(true)
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    code: '',
    description: '',
    serial_number: '',
    lab_id: 0,
    machine_type: '',
    category: 'autre',
    details: '',
    intervention_date: '',
    pdf: null as File | null,
  })

  useEffect(() => {
    const fetchData = async () => {
      setLoadingLabs(true)
      setLoadingCategories(true)

      try {
        const labsData = await getLabs()
        setLabs(labsData || [])
      } catch (err) {
        setError('Impossible de charger les laboratoires')
        console.error(err)
      } finally {
        setLoadingLabs(false)
      }

      try {
        const catsData = await getCurativeCategories()
        if (catsData?.categories && catsData.categories.length > 0) {
          setCategories(catsData.categories)
        }
      } catch (err) {
        console.warn('API catégories indisponible → utilisation des valeurs par défaut')
      } finally {
        setLoadingCategories(false)
      }
    }

    fetchData()
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (form.lab_id === 0) {
      setError('Veuillez sélectionner un laboratoire')
      return
    }
    if (!form.description.trim()) {
      setError('La description du problème est obligatoire')
      return
    }
    if (!form.serial_number.trim()) {
      setError('Le numéro de série est obligatoire')
      return
    }

    setLoading(true)

    try {
      await createCurativeMaintenance({
        code: form.code || undefined,
        description: form.description.trim(),
        serial_number: form.serial_number.trim(),
        lab_id: form.lab_id,
        machine_type: form.machine_type.trim() || 'iFlash',
        category: form.category,
        details: form.details.trim() || undefined,
        intervention_date: form.intervention_date || undefined,
        pdf: form.pdf || undefined,
      })

      router.push(`/${locale}/apps/maintenance/curative`)
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "Erreur lors de la création de l'intervention"
      setError(msg)
      console.error('Erreur création curative:', err)
    } finally {
      setLoading(false)
    }
  }

  const selectedLab = labs.find(l => l.id === form.lab_id)

  return (
    <>
      <style jsx global>{`
        @media print {
          @page { size: A4 portrait; margin: 15mm; }
          body, html { background: white !important; }
          .no-print { display: none !important; }
          .printable-report {
            border: 6px solid #131414 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            padding: 40px !important;
          }
          .print-title { font-size: 28px !important; font-weight: 900 !important; text-align: center; }
          .print-subtitle { font-size: 20px !important; text-align: center; }
          .print-section { margin: 30px 0 !important; }
          .print-label { font-weight: bold; color: #131414; font-size: 14px; }
          .print-value { font-size: 14px; margin-top: 5px; }
        }
      `}</style>

      <Box sx={{ p: { xs: 3, md: 5 }, bgcolor: '#f0fafa', minHeight: '100vh' }}>
        <Paper elevation={4} className="no-print" sx={{ p: 4, mb: 5, borderRadius: 4, border: `2px solid ${primaryColor}`, background: `linear-gradient(135deg, #ffffff 0%, ${lightBg} 100%)` }}>
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 8 }}>
              <Typography variant="h4" fontWeight={800}>
                Nouvelle Intervention Curative
              </Typography>
              <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 1 }}>
                Enregistrement d’une panne et de son intervention sur un analyseur YHLO
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }} display="flex" justifyContent="flex-end">
              <Stack direction="row" spacing={2}>
                <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => router.back()}>
                  Retour
                </Button>
                <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
                  Imprimer
                </Button>
                <Button
                  type="submit"
                  form="curative-form"
                  variant="contained"
                  disabled={loading || loadingLabs || loadingCategories}
                  startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AddIcon />}
                  sx={{ bgcolor: primaryColor, '&:hover': { bgcolor: darkColor } }}
                >
                  Créer l'intervention
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </Paper>

        {error && <Alert severity="error" className="no-print" sx={{ mb: 4 }}>{error}</Alert>}

        <Paper elevation={12} className="printable-report" sx={{ border: '6px solid #131414', borderRadius: 5, bgcolor: 'white' }}>
          <Box sx={{ bgcolor: primaryColor, color: 'white', py: 6, textAlign: 'center' }}>
            <Typography className="print-title" variant="h3" fontWeight={900}>
              YHLO
            </Typography>
            <Typography className="print-subtitle" variant="h4" sx={{ mt: 2 }}>
              FICHE D'INTERVENTION CURATIVE
            </Typography>
            <Typography variant="h6" sx={{ mt: 2 }}>
              iFlash Analyzer
            </Typography>
          </Box>

          <Box sx={{ p: { xs: 4, md: 8 }, py: 6 }}>
            <Box component="form" id="curative-form" onSubmit={handleSubmit}>
              <Grid container spacing={4} className="print-section">
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Code intervention (ex: C201)"
                    fullWidth
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    helperText="Optionnel"
                    className="no-print"
                  />
                  <Typography className="print-label">Code :</Typography>
                  <Typography className="print-value">{form.code || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required disabled={loadingLabs} className="no-print">
                    <InputLabel>Laboratoire</InputLabel>
                    <Select value={form.lab_id} onChange={e => setForm({ ...form, lab_id: Number(e.target.value) })}>
                      <MenuItem value={0} disabled>Sélectionner...</MenuItem>
                      {labs.map(l => (
                        <MenuItem key={l.id} value={l.id}>{l.name} ({l.code})</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Typography className="print-label">Laboratoire :</Typography>
                  <Typography className="print-value">{selectedLab ? `${selectedLab.name} (${selectedLab.code})` : '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Numéro de série *"
                    required
                    fullWidth
                    value={form.serial_number}
                    onChange={e => setForm({ ...form, serial_number: e.target.value })}
                    className="no-print"
                  />
                  <Typography className="print-label">N° Série :</Typography>
                  <Typography className="print-value">{form.serial_number || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Type de machine"
                    fullWidth
                    value={form.machine_type}
                    onChange={e => setForm({ ...form, machine_type: e.target.value })}
                    placeholder="ex: iFlash 1800"
                    className="no-print"
                  />
                  <Typography className="print-label">Type :</Typography>
                  <Typography className="print-value">{form.machine_type || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required className="no-print">
                    <InputLabel>Catégorie de panne</InputLabel>
                    <Select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as string })}>
                      {categories.map(cat => (
                        <MenuItem key={cat.value} value={cat.value}>{cat.label}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Typography className="print-label">Catégorie :</Typography>
                  <Typography className="print-value">
                    {categories.find(c => c.value === form.category)?.label || 'Autre'}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    type="date"
                    label="Date d'intervention"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={form.intervention_date}
                    onChange={e => setForm({ ...form, intervention_date: e.target.value })}
                    className="no-print"
                  />
                  <Typography className="print-label">Date :</Typography>
                  <Typography className="print-value">
                    {form.intervention_date ? new Date(form.intervention_date).toLocaleDateString('fr-FR') : '—'}
                  </Typography>
                </Grid>

                <Grid size={12}>
                  <TextField
                    label="Description du problème *"
                    required
                    fullWidth
                    multiline
                    rows={4}
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    className="no-print"
                  />
                  <Typography className="print-label">Description du problème :</Typography>
                  <Typography className="print-value" sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>
                    {form.description || '—'}
                  </Typography>
                </Grid>

                <Grid size={12}>
                  <TextField
                    label="Détails de l'intervention réalisée"
                    fullWidth
                    multiline
                    rows={6}
                    value={form.details}
                    onChange={e => setForm({ ...form, details: e.target.value })}
                    placeholder="Actions effectuées, pièces remplacées, résultats..."
                    className="no-print"
                  />
                  <Typography className="print-label">Intervention réalisée :</Typography>
                  <Typography className="print-value" sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>
                    {form.details || '—'}
                  </Typography>
                </Grid>

                <Grid size={12} className="no-print">
                  <Button component="label" variant="outlined" startIcon={<PictureAsPdfIcon />}>
                    {form.pdf ? `PDF joint : ${form.pdf.name}` : 'Joindre rapport PDF signé (optionnel)'}
                    <input
                      type="file"
                      hidden
                      accept="application/pdf"
                      onChange={e => {
                        const file = e.target.files?.[0] || null
                        setForm({ ...form, pdf: file })
                      }}
                    />
                  </Button>
                  {form.pdf && (
                    <Typography sx={{ mt: 1, color: 'success.main' }}>
                      Fichier sélectionné : {form.pdf.name} ({(form.pdf.size / 1024 / 1024).toFixed(2)} Mo)
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Paper>
      </Box>
    </>
  )
}

export default CurativeMaintenanceCreate