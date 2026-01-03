// Type Imports
import type { VerticalMenuDataType } from '@/types/menuTypes'
import type { getDictionary } from '@/utils/getDictionary'

// Menu simplifié pour le projet YHLO uniquement
// Home / Labo / Maintenance préventive / Maintenance curative
const verticalMenuData = (dictionary: Awaited<ReturnType<typeof getDictionary>>): VerticalMenuDataType[] => [
  {
    label: 'YHLO',
    icon: 'ri-home-smile-line',
    children: [
      {
        label: 'Home',
        href: '/yahlo/home',
        icon: 'ri-home-2-line'
      },
      {
        label: 'Labo',
        href: '/apps/labs',
        icon: 'ri-hospital-line'
      },
      {
        label: 'Maintenance préventive',
        href: '/apps/maintenance/preventive',
        icon: 'ri-shield-check-line'
      },
      {
        label: 'Maintenance curative',
        href: '/apps/maintenance/curative',
        icon: 'ri-tools-line'
      }
    ]
  }
]

export default verticalMenuData
