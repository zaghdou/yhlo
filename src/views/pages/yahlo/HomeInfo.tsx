import { 
  Box, Grid, Card, CardContent, Typography, Chip, Stack, Button, 
  AvatarGroup, Avatar, LinearProgress, Divider, IconButton 
} from '@mui/material'
import Image from 'next/image'
import Link from 'next/link'

const HomePage = ({ locale }: { locale: string }) => {
  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - 64px)',
        background: 'linear-gradient(to bottom, #f0f9ff 0%, #e0f2fe 50%, #cffafe 100%)',
        position: 'relative',
        overflow: 'hidden',
        py: { xs: 4, md: 8 },
        px: { xs: 3, md: 6, lg: 8 },
      }}
    >
      {/* Cercles décoratifs animés doucement */}
      <Box
        sx={{
          position: 'absolute',
          top: -200,
          left: -200,
          width: 800,
          height: 800,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(13, 139, 161, 0.12), transparent 70%)',
          animation: 'float 20s infinite ease-in-out',
          pointerEvents: 'none',
          '@keyframes float': {
            '0%, 100%': { transform: 'translate(0, 0)' },
            '50%': { transform: 'translate(100px, 100px)' },
          },
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: -200,
          right: -200,
          width: 900,
          height: 900,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.1), transparent 70%)',
          animation: 'float 25s infinite ease-in-out reverse',
          pointerEvents: 'none',
        }}
      />

      <Grid container spacing={6} alignItems="stretch" sx={{ position: 'relative', zIndex: 1 }}>
        {/* === SECTION PRINCIPALE YHLO - TRÈS LARGE ET IMPACTANTE === */}
        <Grid size={{ xs: 12, md: 12, lg: 10, xl: 10 }}>
          <Card
            elevation={24}
            sx={{
              height: '100%',
              borderRadius: 6,
              overflow: 'hidden',
              background: 'linear-gradient(135deg, #0d8ba1 0%, #0a6d85 50%, #085c78 100%)',
              color: 'white',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              boxShadow: '0 30px 60px rgba(13, 139, 161, 0.3)',
              transition: 'transform 0.4s ease',
              '&:hover': { transform: 'translateY(-8px)' },
            }}
          >
            <Box sx={{ textAlign: 'center', px: { xs: 4, md: 8, lg: 12 }, py: { xs: 8, lg: 10 } }}>
              {/* Logo */}
              <Box sx={{ mb: 6 }}>
                <Image
                  src="/images/logos/yhlo.png"
                  alt="YHLO Logo"
                  width={340}
                  height={340}
                  priority
                  style={{
                    filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.4))',
                    borderRadius: '50%',
                    padding: 16,
                    background: 'rgba(255,255,255,0.1)',
                  }}
                />
              </Box>

              {/* Titre principal */}
              <Typography
                variant="h1"
                fontWeight={900}
                sx={{
                  fontSize: { xs: '3.2rem', md: '4.8rem', lg: '6rem' },
                  mb: 3,
                  background: 'linear-gradient(to right, #ffffff, #a8e6cf, #d0f8e8)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-1px',
                }}
              >
                YHLO Tunisia
              </Typography>

              {/* Sous-titre */}
              <Typography variant="h4" fontWeight={700} sx={{ mb: 4, opacity: 0.95 }}>
                Sales & Technical Service Excellence
              </Typography>

              {/* Slogan nouveau */}
              <Typography 
                variant="h5" 
                fontWeight={500} 
                sx={{ 
                  mb: 6, 
                  opacity: 0.9, 
                  fontStyle: 'italic',
                  maxWidth: '900px',
                  mx: 'auto',
                  lineHeight: 1.6
                }}
              >
                Votre partenaire exclusif pour les analyseurs iFlash en Tunisie — 
                Fiabilité, Réactivité, Traçabilité.
              </Typography>

              {/* Chips premium */}
              <Stack direction="row" spacing={4} justifyContent="center" flexWrap="wrap" gap={3}>
                <Chip 
                  icon={<i className="ri-customer-service-2-line" style={{ fontSize: 24 }} />}
                  label="Support 24/7" 
                  sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, fontSize: '1.2rem', py: 3, px: 4, backdropFilter: 'blur(10px)' }} 
                />
                <Chip 
                  icon={<i className="ri-medal-line" style={{ fontSize: 24 }} />}
                  label="Équipe Certifiée YHLO" 
                  sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, fontSize: '1.2rem', py: 3, px: 4 }} 
                />
                <Chip 
                  icon={<i className="ri-shield-check-line" style={{ fontSize: 24 }} />}
                  label="Traçabilité Totale" 
                  sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, fontSize: '1.2rem', py: 3, px: 4 }} 
                />
              </Stack>
            </Box>
          </Card>
        </Grid>

        {/* === COLONNE DROITE - COMPACTE MAIS MODERNE === */}
        <Grid size={{ xs: 12, md: 12, lg: 2, xl: 2 }}>
          <Stack spacing={4} sx={{ height: '100%' }}>
            {/* Chiffres clés */}
            <Card elevation={12} sx={{ borderRadius: 4, bgcolor: 'white', flexGrow: 1 }}>
              <CardContent sx={{ textAlign: 'center', py: 5 }}>
                <Typography variant="h6" fontWeight={800} color="primary" gutterBottom>
                  Chiffres clés
                </Typography>
                <Divider sx={{ my: 3 }} />

                <Stack spacing={4}>
                  <Box>
                    <i className="ri-flask-line" style={{ fontSize: 40, color: '#0d8ba1' }} />
                    <Typography variant="h4" fontWeight={900} color="primary" sx={{ mt: 1 }}>48</Typography>
                    <Typography variant="body2" color="text.secondary">Laboratoires équipés</Typography>
                  </Box>

                  <Box>
                    <i className="ri-checkbox-circle-line" style={{ fontSize: 40, color: '#16a34a' }} />
                    <Typography variant="h4" fontWeight={900} color="success.main">92%</Typography>
                    <Typography variant="body2" color="text.secondary">Interventions dans les délais</Typography>
                  </Box>

                  <Box>
                    <i className="ri-team-line" style={{ fontSize: 40, color: '#6366f1' }} />
                    <Typography variant="h4" fontWeight={900} color="primary">12</Typography>
                    <Typography variant="body2" color="text.secondary">Techniciens qualifiés</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            {/* Accès rapide */}
            <Card elevation={16} sx={{ borderRadius: 4, bgcolor: '#0d8ba1', color: 'white' }}>
              <CardContent sx={{ py: 5, textAlign: 'center' }}>
                <Typography variant="h6" fontWeight={800} gutterBottom>
                  Accès rapide
                </Typography>
                <Stack spacing={3} sx={{ mt: 4 }}>
                  <Button
                    component={Link}
                    href={`/${locale}/apps/maintenance/preventive`}
                    variant="contained"
                    size="large"
                    fullWidth
                    startIcon={<i className="ri-shield-check-line" style={{ fontSize: 20 }} />}
                    sx={{ 
                      bgcolor: 'white', 
                      color: '#0d8ba1', 
                      fontWeight: 700,
                      '&:hover': { bgcolor: '#f0f9ff', transform: 'scale(1.05)' },
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Préventive
                  </Button>

                  <Button
                    component={Link}
                    href={`/${locale}/apps/maintenance/curative`}
                    variant="contained"
                    size="large"
                    fullWidth
                    startIcon={<i className="ri-tools-line" style={{ fontSize: 20 }} />}
                    sx={{ 
                      bgcolor: 'white', 
                      color: '#0d8ba1', 
                      fontWeight: 700,
                      '&:hover': { bgcolor: '#f0f9ff', transform: 'scale(1.05)' },
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Curative
                  </Button>

                  <Button
                    component={Link}
                    href={`/${locale}/labs`}
                    variant="contained"
                    size="large"
                    fullWidth
                    startIcon={<i className="ri-flask-line" style={{ fontSize: 20 }} />}
                    sx={{ 
                      bgcolor: '#085c78', 
                      fontWeight: 700,
                      '&:hover': { bgcolor: '#064c66', transform: 'scale(1.05)' },
                      transition: 'all 0.3s ease'
                    }}
                  >
                    Laboratoires
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  )
}

export default HomePage