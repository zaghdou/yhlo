// app/api/auth/[...nextauth]/route.ts

import NextAuth from 'next-auth'
import { authOptions } from '@/libs/auth'  // Ton fichier avec les options

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }