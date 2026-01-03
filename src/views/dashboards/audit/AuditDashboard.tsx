'use client'

// React Imports
import { useState, useEffect } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid2'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Avatar from '@mui/material/Avatar'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'

// Third-party Imports
import dynamic from 'next/dynamic'

// Component Imports
import CardStatVertical from '@components/card-statistics/Vertical'
import PwcLogo from '@components/layout/shared/PwcLogo'

// Styled Component Imports
const AppReactApexCharts = dynamic(() => import('@/libs/styles/AppReactApexCharts'))

// Données statiques pour la démo
const mockData = {
  totalAudits: 156,
  activeAudits: 89,
  completedAudits: 67,
  highRiskAudits: 23,
  mediumRiskAudits: 45,
  lowRiskAudits: 88,
  complianceRate: 94.2,
  averageCompletionTime: 18.5,
  teamMembers: 45,
  pendingTasks: 23
}

const AuditDashboard = () => {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simuler un chargement
    const timer = setTimeout(() => setIsLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  // Configuration du graphique des audits par mois
  const monthlyAuditsOptions = {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      height: 300
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '55%',
        endingShape: 'rounded'
      },
    },
    dataLabels: {
      enabled: false
    },
    stroke: {
      show: true,
      width: 2,
      colors: ['transparent']
    },
    xaxis: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    },
    yaxis: {
      title: {
        text: 'Nombre d\'Audits'
      }
    },
    fill: {
      opacity: 1
    },
    tooltip: {
      y: {
        formatter: function (val: number) {
          return val + " audits"
        }
      }
    },
    colors: ['#3B82F6', '#10B981', '#F59E0B']
  }

  const monthlyAuditsSeries = [
    {
      name: 'Audits Démarrés',
      data: [31, 40, 28, 51, 42, 109, 100, 120, 80, 95, 110, 140]
    },
    {
      name: 'Audits Terminés',
      data: [25, 35, 22, 45, 38, 95, 88, 105, 70, 82, 95, 125]
    },
    {
      name: 'Audits en Cours',
      data: [6, 5, 6, 6, 4, 14, 12, 15, 10, 13, 15, 15]
    }
  ]

  // Configuration du graphique des risques
  const riskDistributionOptions = {
    chart: {
      type: 'donut',
      toolbar: { show: false }
    },
    labels: ['Risque Élevé', 'Risque Modéré', 'Risque Faible'],
    series: [23, 45, 88],
    colors: ['#EF4444', '#F59E0B', '#10B981'],
    plotOptions: {
      pie: {
        donut: {
          size: '70%'
        }
      }
    },
    legend: {
      position: 'bottom'
    }
  }

  // Données des audits récents
  const recentAudits = [
    {
      id: 'AUD-001',
      name: 'Audit de Conformité SOC 2',
      client: 'TechCorp Inc.',
      status: 'En cours',
      progress: 75,
      risk: 'Modéré',
      deadline: '20 Déc 2024',
      assignee: 'Jean Dupont'
    },
    {
      id: 'AUD-002',
      name: 'Audit Financier Q4',
      client: 'FinanceBank SA',
      status: 'En cours',
      progress: 45,
      risk: 'Faible',
      deadline: '25 Déc 2024',
      assignee: 'Marie Martin'
    },
    {
      id: 'AUD-003',
      name: 'Audit de Sécurité IT',
      client: 'SecureNet Ltd.',
      status: 'En cours',
      progress: 90,
      risk: 'Élevé',
      deadline: '18 Déc 2024',
      assignee: 'Pierre Durand'
    },
    {
      id: 'AUD-004',
      name: 'Audit Opérationnel',
      client: 'OperaCorp',
      status: 'Terminé',
      progress: 100,
      risk: 'Faible',
      deadline: '15 Déc 2024',
      assignee: 'Sophie Bernard'
    }
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Terminé': return 'success'
      case 'En cours': return 'warning'
      case 'En attente': return 'info'
      default: return 'default'
    }
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Élevé': return 'error'
      case 'Modéré': return 'warning'
      case 'Faible': return 'success'
      default: return 'default'
    }
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <LinearProgress sx={{ width: '200px' }} />
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* En-tête du dashboard */}
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
        <PwcLogo size="large" />
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
            Dashboard d'Audit PwC
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Vue d'ensemble complète de tous les audits en cours et des métriques de performance
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={4}>
        {/* Métriques principales */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={mockData.totalAudits.toString()}
            avatarColor='primary'
            trendNumber='+12%'
            title='Total Audits'
            chipText='Cette Année'
            avatarIcon='ri-file-list-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={mockData.activeAudits.toString()}
            avatarColor='warning'
            trendNumber='+8%'
            title='Audits Actifs'
            chipText='vs Mois Précédent'
            avatarIcon='ri-time-line'
            avatarSkin='light'
            chipColor='warning'
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={`${mockData.complianceRate}%`}
            avatarColor='success'
            trendNumber='+2.1%'
            title='Taux de Conformité'
            chipText='Ce Trimestre'
            avatarIcon='ri-check-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={`${mockData.averageCompletionTime}j`}
            avatarColor='info'
            trendNumber='-3j'
            title='Temps Moyen'
            chipText='vs Période Précédente'
            avatarIcon='ri-calendar-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        {/* Graphique des audits par mois */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" component="h2">
                  Évolution des Audits par Mois
                </Typography>
                <Chip label="2024" color="primary" size="small" />
              </Box>
              <AppReactApexCharts
                options={monthlyAuditsOptions}
                series={monthlyAuditsSeries}
                type="bar"
                height={300}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Distribution des risques */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
                Distribution des Risques
              </Typography>
              <AppReactApexCharts
                options={riskDistributionOptions}
                series={riskDistributionOptions.series}
                type="donut"
                height={300}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Audits récents */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
                Audits Récents
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Nom de l'Audit</TableCell>
                      <TableCell>Client</TableCell>
                      <TableCell>Statut</TableCell>
                      <TableCell>Progression</TableCell>
                      <TableCell>Risque</TableCell>
                      <TableCell>Deadline</TableCell>
                      <TableCell>Assigné</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentAudits.map((audit) => (
                      <TableRow key={audit.id}>
                        <TableCell>
                          <Chip label={audit.id} size="small" color="primary" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {audit.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {audit.client}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={audit.status} 
                            size="small" 
                            color={getStatusColor(audit.status) as any}
                          />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <LinearProgress 
                              variant="determinate" 
                              value={audit.progress} 
                              sx={{ width: 60, height: 6, borderRadius: 3 }}
                            />
                            <Typography variant="body2" sx={{ minWidth: 35 }}>
                              {audit.progress}%
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={audit.risk} 
                            size="small" 
                            color={getRiskColor(audit.risk) as any}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {audit.deadline}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                              {audit.assignee.split(' ').map(n => n[0]).join('')}
                            </Avatar>
                            <Typography variant="body2">
                              {audit.assignee}
                            </Typography>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Résumé des risques */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
                Résumé des Risques
              </Typography>
              <Box sx={{ space: 2 }}>
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Risque Élevé
                    </Typography>
                    <Chip label={mockData.highRiskAudits} size="small" color="error" />
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={(mockData.highRiskAudits / mockData.totalAudits) * 100} 
                    sx={{ height: 8, borderRadius: 4, backgroundColor: 'error.light' }}
                    color="error"
                  />
                </Box>
                
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Risque Modéré
                    </Typography>
                    <Chip label={mockData.mediumRiskAudits} size="small" color="warning" />
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={(mockData.mediumRiskAudits / mockData.totalAudits) * 100} 
                    sx={{ height: 8, borderRadius: 4, backgroundColor: 'warning.light' }}
                    color="warning"
                  />
                </Box>
                
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Risque Faible
                    </Typography>
                    <Chip label={mockData.lowRiskAudits} size="small" color="success" />
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={(mockData.lowRiskAudits / mockData.totalAudits) * 100} 
                    sx={{ height: 8, borderRadius: 4, backgroundColor: 'success.light' }}
                    color="success"
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default AuditDashboard

