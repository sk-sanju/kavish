import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '../index.css';
import { AppProviders } from '../components/providers/AppProviders';
import { AppShell } from '../components/layout/AppShell';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#641E2B',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://kavish.xenotrix.in'),
  title: {
    default: 'Kavish Handlooms — Kuthampully Sarees, Set Mundus & Kerala Wear',
    template: '%s | Kavish Handlooms',
  },
  description:
    "Shop handwoven Kuthampully sarees, set mundus, men's mundus, shirts and kids' wear from Kavish Handlooms, Thrissur. Pan-India delivery, 7-day size exchange and secure Razorpay checkout.",
  keywords: [
    'Kavish Handlooms',
    'Kuthampully Kasavu sarees',
    'Kerala set mundu',
    'Kerala wedding sarees',
    'Onam sarees',
    'handwoven mundu',
    'Kerala shirts',
    'kids Kerala ethnic wear',
  ],
  authors: [{ name: 'Kavish Handlooms Pvt. Ltd.' }],
  creator: 'Kavish Handlooms',
  publisher: 'Kavish Handlooms',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://kavish.xenotrix.in',
    title: 'Kavish Handlooms — Kuthampully Sarees, Mundus & Kerala Wear',
    description:
      'Handwoven Kuthampully sarees, set mundus, shirts and kids’ wear delivered across India.',
    siteName: 'Kavish Handlooms',
    images: [
      {
        url: '/assets/banners/hero_kavish.jpg',
        width: 1200,
        height: 630,
        alt: 'Kavish Handlooms Kuthampully Sarees and Mundus',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kavish Handlooms',
    description:
      'Handwoven Kuthampully sarees, set mundus, shirts and kids’ wear delivered across India.',
    images: ['/assets/banners/hero_kavish.jpg'],
  },
  icons: {
    icon: '/assets/logo.png',
    apple: '/assets/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Fonts & Razorpay preconnects — max 2 fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://checkout.razorpay.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://checkout.razorpay.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Source+Sans+3:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />

        {/* Structured Data (Schema.org JSON-LD) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'ClothingStore',
              name: 'Kavish Handlooms',
              legalName: 'Kavish Handlooms Pvt. Ltd.',
              url: 'https://kavish.xenotrix.in',
              logo: 'https://kavish.xenotrix.in/assets/logo.png',
              description: 'Handwoven Kuthampully sarees, set mundus, shirts and kids wear from Kerala.',
              telephone: '+919539251789',
              email: 'kavishlooms@gmail.com',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'Kuthampully Handloom Village, Near Thiruvilwamala',
                addressLocality: 'Thrissur',
                addressRegion: 'Kerala',
                postalCode: '680594',
                addressCountry: 'IN',
              },
              priceRange: '₹₹',
              paymentAccepted: 'Cash, Credit Card, Debit Card, UPI, Net Banking',
              currenciesAccepted: 'INR',
            }),
          }}
        />
      </head>
      <body className="bg-[#F8F5EF] text-[#292522] antialiased selection:bg-[#641E2B] selection:text-[#F8F5EF] overflow-x-clip min-h-dvh" suppressHydrationWarning>
        {/* Razorpay Checkout SDK — ready after page hydration so popup opens instantly */}
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />

        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
