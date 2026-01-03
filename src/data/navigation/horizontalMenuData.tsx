// Type Imports
import type { HorizontalMenuDataType } from '@/types/menuTypes'
import type { getDictionary } from '@/utils/getDictionary'

// Menu horizontal également simplifié pour YHLO si jamais tu actives ce layout
const horizontalMenuData = (dictionary: Awaited<ReturnType<typeof getDictionary>>): HorizontalMenuDataType[] => [
  {
    label: 'YHLO',
    icon: 'ri-home-smile-line',
    children: [
      {
        label: 'Home',
        icon: 'ri-home-2-line',
        href: '/yahlo/home'
      },
      {
        label: 'Labo',
        icon: 'ri-hospital-line',
        href: '/apps/labs'
      },
      {
        label: 'Maintenance préventive',
        icon: 'ri-shield-check-line',
        href: '/apps/maintenance/preventive'
      },
      {
        label: 'Maintenance curative',
        icon: 'ri-tools-line',
        href: '/apps/maintenance/curative'
      }
    ]
  }
]

export default horizontalMenuData
