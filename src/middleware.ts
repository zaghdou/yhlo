// src/middleware.ts

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // === 1. Laisser passer les assets, API NextAuth, fichiers statiques, uploads ===
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/assets') ||
    pathname.startsWith('/uploads') // Important pour les PDFs générés
  ) {
    return NextResponse.next()
  }

  // === 2. Récupérer le token JWT (session NextAuth) ===
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  })

  const segments = pathname.split('/').filter(Boolean)

  if (segments.length === 0) {
    return NextResponse.next()
  }

  const [lang, ...rest] = segments
  let restPath = rest.join('/')

  // Enlever le trailing slash
  if (restPath.endsWith('/')) {
    restPath = restPath.slice(0, -1)
  }

  // === 3. Pages publiques (login, etc.) ===
  const firstSegmentAfterLang = rest[0] || ''
  const publicPages = ['login', 'register', 'forgot-password', '']
  if (publicPages.includes(firstSegmentAfterLang)) {
    return NextResponse.next()
  }

  // === 4. Si pas connecté → redirection vers login ===
  if (!token) {
    const loginUrl = new URL(`/${lang}/login`, request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  const role = (token.role as string) || 'user'

  // === 5. Routes autorisées pour TOUS les utilisateurs connectés (admin + lab) ===
  const allowedForAll = [
    'yahlo/home',
    'apps/maintenance/preventive',                    // Liste + détail
    'apps/maintenance/preventive/history-by-lab',     // Historique par labo
    'apps/maintenance/curative',                      // Liste + détail
    'apps/maintenance/history',                       // Historique global (si tu l'as)
  ]

  const isAllowedForAll = allowedForAll.some(
    (prefix) => restPath === prefix || restPath.startsWith(prefix + '/')
  )

  if (isAllowedForAll) {
    return NextResponse.next()
  }

  // === 6. Routes UNIQUEMENT pour ADMIN ===
  if (role === 'admin') {
    const allowedForAdmin = [
      // Gestion des maintenances (création/édition)
      'apps/maintenance/preventive/new',
      'apps/maintenance/preventive/edit',
      'apps/maintenance/curative/new',
      'apps/maintenance/curative/edit',

      // Modules de gestion admin
      'apps/labs',
      'apps/users',

      // NOUVEAU MODULE
      'apps/packing',  // ← Packing Lists : liste, création, édition, détail, suppression
    ]

    const isAllowedForAdmin = allowedForAdmin.some(
      (prefix) => restPath === prefix || restPath.startsWith(prefix + '/')
    )

    if (isAllowedForAdmin) {
      return NextResponse.next()
    }
  }

  // === 7. Tout le reste → redirection vers l'accueil ===
  const homeUrl = new URL(`/${lang}/yahlo/home`, request.url)
  return NextResponse.redirect(homeUrl)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}