// app/layout.tsx  — Root layout with providers

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: {
    default: 'Alumni Portal — Stay Connected',
    template: '%s | Alumni Portal',
  },
  description: 'Connect students, alumni, and administration in one unified platform.',
  keywords: ['alumni', 'college', 'networking', 'career', 'mentorship'],
  authors: [{ name: 'Alumni Portal Team' }],
  openGraph: {
    type: 'website',
    title: 'Alumni Portal',
    description: 'Connect students, alumni, and administration in one unified platform.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} antialiased`}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}
