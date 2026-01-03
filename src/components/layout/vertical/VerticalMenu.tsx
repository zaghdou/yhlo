'use client'

import { useCallback } from 'react'
import { useParams } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import PerfectScrollbar from 'react-perfect-scrollbar'
import { Menu, MenuItem } from '@menu/vertical-menu'
import useVerticalNav from '@menu/hooks/useVerticalNav'
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import Typography from '@mui/material/Typography'

type RenderExpandIconProps = {
  open?: boolean
  transitionDuration?: number
}

const RenderExpandIcon = ({ open, transitionDuration }: RenderExpandIconProps) => (
  <StyledVerticalNavExpandIcon open={open} transitionDuration={transitionDuration}>
    <i className='ri-arrow-right-s-line' />
  </StyledVerticalNavExpandIcon>
)

const VerticalMenu = () => {
  const theme = useTheme()
  const verticalNavOptions = useVerticalNav()
  const params = useParams()
  const { lang: locale } = params as { lang: string }

  const { isBreakpointReached, transitionDuration } = verticalNavOptions
  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar

  const { data: session } = useSession()

  // Récupération sécurisée des données de session
  const role = session?.user?.role as 'admin' | 'lab' | undefined
  const userLabId = session?.user?.labId as number | null
  const userName = session?.user?.name as string | undefined

  const handleUserLogout = useCallback(async () => {
    await signOut({
      redirect: true,
      callbackUrl: `/${locale}/login`
    })
  }, [locale])

  // Détermination des permissions
  const isAdmin = role === 'admin'
  const isLab = role === 'lab'
  const isReadOnly = isLab // Les utilisateurs lab sont en lecture seule
  const canSeeMaintenance = isAdmin || isLab

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Menu principal */}
      <Box sx={{ flexGrow: 1, position: 'relative' }}>
        <ScrollWrapper
          {...(isBreakpointReached
            ? {
                className: 'bs-full overflow-y-auto overflow-x-hidden',
                onScroll: (container: HTMLElement | null) => container && (container.scrollTop = 0)
              }
            : {
                options: { wheelPropagation: false, suppressScrollX: true }
              })}
        >
          <Menu
            popoutMenuOffset={{ mainAxis: 17 }}
            menuItemStyles={menuItemStyles(verticalNavOptions, theme)}
            renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
          >
            {/* Accueil */}
            <MenuItem href={`/${locale}/yahlo/home`} icon={<i className='ri-home-2-line' />}>
              Accueil YHLO
            </MenuItem>

            {/* === SECTION MAINTENANCES === */}
            {canSeeMaintenance && (
              <>
                <MenuItem
                  href={`/${locale}/apps/maintenance/preventive`}
                  icon={<i className='ri-shield-check-line' />}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
                    <span>Maintenance préventive</span>
                    {isReadOnly && (
                      <Chip
                        label="Consultation"
                        size="small"
                        color="info"
                        variant="outlined"
                        sx={{ ml: 2, fontSize: '0.675rem', height: 20 }}
                      />
                    )}
                  </Box>
                </MenuItem>

                <MenuItem
                  href={`/${locale}/apps/maintenance/curative`}
                  icon={<i className='ri-tools-line' />}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
                    <span>Maintenance curative</span>
                    {isReadOnly && (
                      <Chip
                        label="Consultation"
                        size="small"
                        color="info"
                        variant="outlined"
                        sx={{ ml: 2, fontSize: '0.675rem', height: 20 }}
                      />
                    )}
                  </Box>
                </MenuItem>
              </>
            )}

            {/* === SECTION ADMIN UNIQUEMENT === */}
            {isAdmin && (
              <>
                <MenuItem href={`/${locale}/apps/labs`} icon={<i className='ri-hospital-line' />}>
                  Gestion des laboratoires
                </MenuItem>

                

                {/* === NOUVEAU : PACKING LISTS === */}
                <MenuItem href={`/${locale}/apps/packing`} icon={<i className='ri-box-line' />}>
                  Packing Lists
                </MenuItem>
              </>
            )}

            {/* Optionnel : Historique par labo */}
            {isLab && userLabId && (
              <MenuItem
                href={`/${locale}/apps/maintenance/lab-history`}
                icon={<i className='ri-history-line' />}
              >
                Historique de mon laboratoire
              </MenuItem>
            )}
          </Menu>
        </ScrollWrapper>
      </Box>

      {/* Pied du menu : Infos utilisateur + Déconnexion */}
      <Box sx={{ p: 4, mt: 'auto', borderTop: `1px solid ${theme.palette.divider}` }}>
        {/* Affichage du nom et rôle */}
        <Box sx={{ mb: 3, textAlign: 'center' }}>
          <Typography variant="subtitle2" fontWeight={600}>
            {userName || 'Utilisateur'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {isAdmin ? 'Administrateur' : isLab ? 'Laboratoire' : 'Rôle inconnu'}
            {isReadOnly && ' · Lecture seule'}
          </Typography>
        </Box>

        <Button
          fullWidth
          variant="contained"
          color="error"
          size="medium"
          startIcon={<i className='ri-logout-box-r-line' />}
          onClick={handleUserLogout}
        >
          Déconnexion
        </Button>
      </Box>
    </Box>
  )
}

export default VerticalMenu