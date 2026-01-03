'use client'

import { useMemo, useState } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid2'
import IconButton from '@mui/material/IconButton'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'

type Lab = {
  id: number
  name: string
  date: string
  day: string
  code: 'S101' | 'S102'
}

const defaultLabs: Lab[] = [
  { id: 1, name: 'Laboratoire Central Tunis', date: '2024-01-15', day: 'Lundi', code: 'S101' },
  { id: 2, name: 'BioDiag Sousse', date: '2024-02-10', day: 'Jeudi', code: 'S102' },
  { id: 3, name: 'Medilab Sfax', date: '2024-02-22', day: 'Mardi', code: 'S101' }
]

const LabManagement = () => {
  const [labs, setLabs] = useState<Lab[]>(defaultLabs)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editedLab, setEditedLab] = useState<Lab | null>(null)

  const title = editedLab ? 'Modifier le labo' : 'Ajouter un labo'

  const handleOpen = (lab?: Lab) => {
    setEditedLab(
      lab ?? {
        id: Date.now(),
        name: '',
        date: new Date().toISOString().slice(0, 10),
        day: 'Lundi',
        code: 'S101'
      }
    )
    setDialogOpen(true)
  }

  const handleClose = () => setDialogOpen(false)

  const handleSave = () => {
    if (!editedLab) return
    setLabs(prev => {
      const exists = prev.some(l => l.id === editedLab.id)
      return exists ? prev.map(l => (l.id === editedLab.id ? editedLab : l)) : [...prev, editedLab]
    })
    setDialogOpen(false)
  }

  const handleDelete = (id: number) => {
    setLabs(prev => prev.filter(l => l.id !== id))
  }

  const stats = useMemo(() => {
    const total = labs.length
    const s101 = labs.filter(l => l.code === 'S101').length
    const s102 = labs.filter(l => l.code === 'S102').length
    return { total, s101, s102 }
  }, [labs])

  return (
    <Box sx={{ p: { xs: 3, md: 5 } }}>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Typography variant='h4' fontWeight={800} gutterBottom>
            Gestion des laboratoires
          </Typography>
          <Typography variant='body1' color='text.secondary' gutterBottom>
            Suivez vos labos, leurs dates de planification et la répartition des équipements S101/S102.
          </Typography>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} display='flex' justifyContent={{ md: 'flex-end', xs: 'flex-start' }}>
          <Button variant='contained' startIcon={<i className='ri-add-line' />} onClick={() => handleOpen()}>
            Ajouter un labo
          </Button>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={8} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant='subtitle2' color='text.secondary'>
                Total labos
              </Typography>
              <Typography variant='h4' fontWeight={800}>
                {stats.total}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={8} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant='subtitle2' color='text.secondary'>
                S101
              </Typography>
              <Typography variant='h4' fontWeight={800}>
                {stats.s101}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={8} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant='subtitle2' color='text.secondary'>
                S102
              </Typography>
              <Typography variant='h4' fontWeight={800}>
                {stats.s102}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Card elevation={10} sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack direction='row' justifyContent='space-between' alignItems='center' mb={2} flexWrap='wrap' gap={2}>
                <Typography variant='h6' fontWeight={700}>
                  Liste des labos
                </Typography>
                <Button variant='outlined' startIcon={<i className='ri-refresh-line' />} onClick={() => setLabs(defaultLabs)}>
                  Réinitialiser
                </Button>
              </Stack>
              <Divider sx={{ mb: 2 }} />
              <Table size='small'>
                <TableHead>
                  <TableRow>
                    <TableCell>Nom</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Jour</TableCell>
                    <TableCell>Code</TableCell>
                    <TableCell align='right'>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {labs.map(lab => (
                    <TableRow key={lab.id} hover>
                      <TableCell>{lab.name}</TableCell>
                      <TableCell>{lab.date}</TableCell>
                      <TableCell>{lab.day}</TableCell>
                      <TableCell>
                        <Chip
                          label={lab.code}
                          color={lab.code === 'S101' ? 'primary' : 'secondary'}
                          size='small'
                          variant='outlined'
                        />
                      </TableCell>
                      <TableCell align='right'>
                        <IconButton size='small' onClick={() => handleOpen(lab)}>
                          <i className='ri-edit-2-line' />
                        </IconButton>
                        <IconButton size='small' color='error' onClick={() => handleDelete(lab.id)}>
                          <i className='ri-delete-bin-6-line' />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                  {labs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <Typography align='center' color='text.secondary'>
                          Aucun labo pour le moment.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={dialogOpen} onClose={handleClose} fullWidth maxWidth='sm'>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                label='Nom du labo'
                fullWidth
                value={editedLab?.name ?? ''}
                onChange={e => setEditedLab(prev => (prev ? { ...prev, name: e.target.value } : prev))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label='Date'
                type='date'
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={editedLab?.date ?? ''}
                onChange={e => setEditedLab(prev => (prev ? { ...prev, date: e.target.value } : prev))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label='Jour'
                fullWidth
                value={editedLab?.day ?? ''}
                onChange={e => setEditedLab(prev => (prev ? { ...prev, day: e.target.value } : prev))}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <InputLabel id='code-label'>Code (S101 / S102)</InputLabel>
              <Select
                labelId='code-label'
                fullWidth
                value={editedLab?.code ?? 'S101'}
                onChange={e => setEditedLab(prev => (prev ? { ...prev, code: e.target.value as Lab['code'] } : prev))}
              >
                <MenuItem value='S101'>S101</MenuItem>
                <MenuItem value='S102'>S102</MenuItem>
              </Select>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Annuler</Button>
          <Button variant='contained' onClick={handleSave} disabled={!editedLab?.name}>
            Enregistrer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default LabManagement

