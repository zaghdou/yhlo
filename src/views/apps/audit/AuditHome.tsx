'use client'

// React Imports
import { useState } from 'react'
import { useRouter } from 'next/navigation'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import Avatar from '@mui/material/Avatar'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'

// Component Imports
import PwcLogo from '@components/layout/shared/PwcLogo'

// Icons
import AssessmentIcon from '@mui/icons-material/Assessment'
import SecurityIcon from '@mui/icons-material/Security'
import TimelineIcon from '@mui/icons-material/Timeline'
import ReportIcon from '@mui/icons-material/Report'
import ComplianceIcon from '@mui/icons-material/Compliance'
import AnalyticsIcon from '@mui/icons-material/Analytics'

const AuditHome = () => {
  const router = useRouter()
  const [activeModule, setActiveModule] = useState<string | null>(null)

  // Données des modules d'audit
  const auditModules = [
    {
      id: 'compliance',
      title: 'Audit de Conformité',
      description: 'Vérification de la conformité aux réglementations et standards',
      icon: <ComplianceIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      color: 'primary',
      progress: 85,
      status: 'En cours',
      tasks: 12,
      completed: 8
    },
    {
      id: 'security',
      title: 'Audit de Sécurité',
      description: 'Évaluation des risques de sécurité et vulnérabilités',
      icon: <SecurityIcon sx={{ fontSize: 40, color: 'error.main' }} />,
      color: 'error',
      progress: 72,
      status: 'En cours',
      tasks: 15,
      completed: 11
    },
    {
      id: 'financial',
      title: 'Audit Financier',
      description: 'Contrôle des processus financiers et reporting',
      icon: <AssessmentIcon sx={{ fontSize: 40, color: 'success.main' }} />,
      color: 'success',
      progress: 95,
      status: 'Terminé',
      tasks: 20,
      completed: 20
    },
    {
      id: 'operational',
      title: 'Audit Opérationnel',
      description: 'Évaluation de l\'efficacité des processus opérationnels',
      icon: <TimelineIcon sx={{ fontSize: 40, color: 'warning.main' }} />,
      color: 'warning',
      progress: 60,
      status: 'En cours',
      tasks: 18,
      completed: 11
    },
    {
      id: 'reporting',
      title: 'Reporting & Analytics',
      description: 'Génération de rapports et analyses d\'audit',
      icon: <ReportIcon sx={{ fontSize: 40, color: 'info.main' }} />,
      color: 'info',
      progress: 45,
      status: 'En cours',
      tasks: 10,
      completed: 4
    },
    {
      id: 'dashboard',
      title: 'Dashboard Principal',
      description: 'Vue d\'ensemble de tous les audits en cours',
      icon: <AnalyticsIcon sx={{ fontSize: 40, color: 'secondary.main' }} />,
      color: 'secondary',
      progress: 100,
      status: 'Disponible',
      tasks: 0,
      completed: 0
    }
  ]

  // Métriques globales
  const globalMetrics = {
    totalAudits: 75,
    activeAudits: 23,
    completedAudits: 52,
    complianceRate: 87.5,
    riskLevel: 'Modéré',
    nextDeadline: '15 Déc 2024'
  }

  const handleModuleClick = (moduleId: string) => {
    setActiveModule(moduleId)
    // Navigation vers le module spécifique
    if (moduleId === 'dashboard') {
      router.push('/dashboards/pwc')
    } else {
      router.push(`/apps/audit/${moduleId}`)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Terminé': return 'success'
      case 'En cours': return 'warning'
      case 'Disponible': return 'info'
      default: return 'default'
    }
  }

  return (
    <Box sx={{ p: 4, backgroundColor: 'grey.50', minHeight: '100vh' }}>
      {/* En-tête principal */}
      <Box sx={{ mb: 6, textAlign: 'center' }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
          <PwcLogo size="large" />
        </Box>
        <Typography variant="h2" component="h1" sx={{ 
          fontWeight: 'bold', 
          color: 'text.primary',
          mb: 2,
          background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Application d'AUDIT PwC
        </Typography>
        <Typography variant="h5" color="text.secondary" sx={{ mb: 3 }}>
          Plateforme complète de gestion et d'exécution des audits
        </Typography>
        <Chip 
          label={`Taux de conformité global: ${globalMetrics.complianceRate}%`}
          color="success"
          size="large"
          sx={{ fontSize: '1.1rem', py: 1 }}
        />
      </Box>

      {/* Métriques globales */}
      <Grid container spacing={3} sx={{ mb: 6 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', textAlign: 'center' }}>
            <CardContent>
              <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'primary.main', mb: 1 }}>
                {globalMetrics.totalAudits}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Total Audits
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', textAlign: 'center' }}>
            <CardContent>
              <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'warning.main', mb: 1 }}>
                {globalMetrics.activeAudits}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Audits Actifs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', textAlign: 'center' }}>
            <CardContent>
              <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'success.main', mb: 1 }}>
                {globalMetrics.completedAudits}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Audits Terminés
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ height: '100%', textAlign: 'center' }}>
            <CardContent>
              <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'info.main', mb: 1 }}>
                {globalMetrics.riskLevel}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Niveau de Risque
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Modules d'audit */}
      <Typography variant="h4" component="h2" sx={{ mb: 4, fontWeight: 'bold', color: 'text.primary' }}>
        Modules d'Audit Disponibles
      </Typography>
      
      <Grid container spacing={3}>
        {auditModules.map((module) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={module.id}>
            <Card 
              sx={{ 
                height: '100%', 
                cursor: 'pointer',
                transition: 'all 0.3s ease-in-out',
                transform: activeModule === module.id ? 'scale(1.02)' : 'scale(1)',
                '&:hover': {
                  transform: 'scale(1.02)',
                  boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
                }
              }}
              onClick={() => handleModuleClick(module.id)}
            >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  {module.icon}
                  <Box sx={{ ml: 2, flex: 1 }}>
                    <Typography variant="h6" component="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {module.title}
                    </Typography>
                    <Chip 
                      label={module.status} 
                      color={getStatusColor(module.status) as any}
                      size="small"
                    />
                  </Box>
                </Box>
                
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3, lineHeight: 1.6 }}>
                  {module.description}
                </Typography>

                {module.tasks > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Progression
                      </Typography>
                      <Typography variant="body2" fontWeight="bold">
                        {module.completed}/{module.tasks}
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={module.progress} 
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                )}

                <Button
                  variant="contained"
                  fullWidth
                  sx={{ 
                    mt: 'auto',
                    background: `linear-gradient(45deg, ${module.color}.main, ${module.color}.light)`,
                    '&:hover': {
                      background: `linear-gradient(45deg, ${module.color}.dark, ${module.color}.main)`,
                    }
                  }}
                >
                  Accéder au Module
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Section d'actions rapides */}
      <Box sx={{ mt: 6 }}>
        <Typography variant="h4" component="h2" sx={{ mb: 3, fontWeight: 'bold', color: 'text.primary' }}>
          Actions Rapides
        </Typography>
        <Paper sx={{ p: 3, backgroundColor: 'primary.light', color: 'primary.contrastText' }}>
          <Grid container spacing={3} alignItems="center">
            <Grid size={{ xs: 12, md: 8 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Prochain Deadline: {globalMetrics.nextDeadline}
              </Typography>
              <Typography variant="body1">
                Vous avez des audits en cours qui nécessitent votre attention immédiate.
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: 'center' }}>
              <Button
                variant="contained"
                size="large"
                sx={{ 
                  backgroundColor: 'white',
                  color: 'primary.main',
                  '&:hover': {
                    backgroundColor: 'grey.100',
                  }
                }}
              >
                Voir les Tâches
              </Button>
            </Grid>
          </Grid>
        </Paper>
      </Box>
    </Box>
  )
}

export default AuditHome

