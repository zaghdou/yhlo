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

// Third-party Imports
import dynamic from 'next/dynamic'

// Component Imports
import CardStatVertical from '@components/card-statistics/Vertical'
import PwcLogo from '@components/layout/shared/PwcLogo'

// Styled Component Imports
const AppReactApexCharts = dynamic(() => import('@/libs/styles/AppReactApexCharts'))

// Données statiques pour la démo
const mockData = {
  totalProjects: 156,
  activeProjects: 89,
  completedProjects: 67,
  totalRevenue: 2847000,
  monthlyGrowth: 12.5,
  clientSatisfaction: 94.2,
  teamMembers: 45,
  pendingTasks: 23
}

const PwcDashboard = () => {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simuler un chargement
    const timer = setTimeout(() => setIsLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  // Configuration du graphique des revenus
  const revenueChartOptions = {
    chart: {
      type: 'area',
      toolbar: { show: false },
      sparkline: { enabled: true }
    },
    stroke: {
      curve: 'smooth',
      width: 2
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.7,
        opacityTo: 0.2,
        stops: [0, 100]
      }
    },
    colors: ['#3B82F6'],
    series: [{
      name: 'Revenue',
      data: [31, 40, 28, 51, 42, 109, 100, 120, 80, 95, 110, 140]
    }],
    xaxis: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    }
  }

  // Configuration du graphique des projets
  const projectsChartOptions = {
    chart: {
      type: 'donut',
      toolbar: { show: false }
    },
    labels: ['Active', 'Completed', 'Planning'],
    series: [89, 67, 23],
    colors: ['#10B981', '#3B82F6', '#F59E0B'],
    plotOptions: {
      pie: {
        donut: {
          size: '70%'
        }
      }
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
            PwC Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Welcome back! Here's what's happening with your projects today.
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={4}>
        {/* Métriques principales */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={`$${(mockData.totalRevenue / 1000000).toFixed(1)}M`}
            avatarColor='primary'
            trendNumber={`+${mockData.monthlyGrowth}%`}
            title='Total Revenue'
            chipText='This Year'
            avatarIcon='ri-money-dollar-circle-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={mockData.totalProjects.toString()}
            avatarColor='success'
            trendNumber='+8%'
            title='Total Projects'
            chipText='vs Last Month'
            avatarIcon='ri-folder-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={`${mockData.clientSatisfaction}%`}
            avatarColor='warning'
            trendNumber='+2.1%'
            title='Client Satisfaction'
            chipText='This Quarter'
            avatarIcon='ri-heart-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            stats={mockData.teamMembers.toString()}
            avatarColor='info'
            trendNumber='+3'
            title='Team Members'
            chipText='This Month'
            avatarIcon='ri-team-line'
            avatarSkin='light'
            chipColor='success'
          />
        </Grid>

        {/* Graphique des revenus */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" component="h2">
                  Revenue Overview
                </Typography>
                <Chip label="2024" color="primary" size="small" />
              </Box>
              <AppReactApexCharts
                options={revenueChartOptions}
                series={revenueChartOptions.series}
                type="area"
                height={300}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Graphique des projets */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
                Project Status
              </Typography>
              <AppReactApexCharts
                options={projectsChartOptions}
                series={projectsChartOptions.series}
                type="donut"
                height={300}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Projets actifs */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
                Active Projects
              </Typography>
              <Box sx={{ space: 2 }}>
                {[
                  { name: 'Digital Transformation', progress: 75, status: 'In Progress' },
                  { name: 'Cloud Migration', progress: 45, status: 'Planning' },
                  { name: 'Security Audit', progress: 90, status: 'Review' },
                  { name: 'Data Analytics', progress: 30, status: 'Development' }
                ].map((project, index) => (
                  <Box key={index} sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {project.name}
                      </Typography>
                      <Chip 
                        label={project.status} 
                        size="small" 
                        color={project.status === 'In Progress' ? 'primary' : 
                               project.status === 'Planning' ? 'warning' : 
                               project.status === 'Review' ? 'success' : 'info'}
                      />
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={project.progress} 
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                      {project.progress}% Complete
                    </Typography>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Tâches en attente */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
                Pending Tasks
              </Typography>
              <Box sx={{ space: 2 }}>
                {[
                  { title: 'Review Q4 Reports', priority: 'High', assignee: 'John Doe', due: 'Today' },
                  { title: 'Client Meeting Prep', priority: 'Medium', assignee: 'Jane Smith', due: 'Tomorrow' },
                  { title: 'Budget Approval', priority: 'High', assignee: 'Mike Johnson', due: 'Dec 15' },
                  { title: 'Team Training', priority: 'Low', assignee: 'Sarah Wilson', due: 'Dec 20' }
                ].map((task, index) => (
                  <Box key={index} sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 2, 
                    p: 2, 
                    mb: 2, 
                    bgcolor: 'background.default',
                    borderRadius: 1
                  }}>
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                      {task.assignee.split(' ').map(n => n[0]).join('')}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {task.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {task.assignee} • Due: {task.due}
                      </Typography>
                    </Box>
                    <Chip 
                      label={task.priority} 
                      size="small" 
                      color={task.priority === 'High' ? 'error' : 
                             task.priority === 'Medium' ? 'warning' : 'success'}
                    />
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default PwcDashboard
