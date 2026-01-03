// src/libs/auth.ts

import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'

type UserRole = 'admin' | 'lab'

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,

  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const { email, password } = credentials

        // Comptes statiques en développement
        const users = {
          // Admin global
          'admin@materialize.com': {
            id: '1',
            email: 'admin@materialize.com',
            name: 'Administrateur',
            role: 'admin' as UserRole,
            labId: null, // admin voit tout
          },

          // Utilisateurs laboratoires
          'barouni@yhlo.com': {
            id: '2',
            email: 'barouni@yhlo.com',
            name: 'Barouni Lab',
            role: 'lab' as UserRole,
            labId: 1, // Doit correspondre à l'ID du labo dans la BDD
          },

          'labo1@yhlo.com': {
            id: '3',
            email: 'labo1@yhlo.com',
            name: 'Laboratoire 1',
            role: 'lab' as UserRole,
            labId: 2,
          },

          'labo2@yhlo.com': {
            id: '4',
            email: 'labo2@yhlo.com',
            name: 'Laboratoire Central',
            role: 'lab' as UserRole,
            labId: 3,
          },

          // Tu peux en ajouter autant que tu veux
        }

        const userKey = Object.keys(users).find(key => key === email.toLowerCase())
        if (userKey && password === 'lab123') { // Mot de passe commun pour tous les labos (à changer plus tard)
          return users[userKey as keyof typeof users]
        }

        // Mot de passe spécifique admin
        if (email === 'admin@materialize.com' && password === 'admin') {
          return users['admin@materialize.com']
        }

        return null
      }
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },

  pages: {
    signIn: '/login',
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role
        token.labId = (user as any).labId ?? null
        token.name = user.name
      }
      return token
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as UserRole
        session.user.labId = token.labId as number | null
        session.user.name = token.name as string
      }
      return session
    },
  },

  debug: process.env.NODE_ENV === 'development',
}