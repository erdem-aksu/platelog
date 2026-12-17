import type { Metadata, Viewport } from 'next';
import './globals.css';
import { I18nProvider } from '@/components/I18nProvider';
import { ProfileProvider } from '@/components/ProfileProvider';
import { DialogProvider } from '@/components/DialogProvider';
import { BottomNav } from '@/components/BottomNav';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { BrowserModeBanner } from '@/components/BrowserModeBanner';
import { withBasePath } from '@/lib/api-client';

export const metadata: Metadata = {
  title: 'PlateLog — Antrenman & Beslenme Takip',
  description: 'Gizlilik odaklı antrenman, rutin, plaka matematiği, beslenme ve kilo takip uygulaması',
  icons: {
    icon: [
      { url: withBasePath('/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { url: withBasePath('/icon-512.png'), sizes: '512x512', type: 'image/png' },
      { url: withBasePath('/icon.svg'), type: 'image/svg+xml' },
    ],
    shortcut: [{ url: withBasePath('/icon-192.png'), sizes: '192x192', type: 'image/png' }],
    apple: [{ url: withBasePath('/icon-192.png'), sizes: '192x192', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PlateLog',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  interactiveWidget: 'resizes-content',
};

// If English is selected, hide the Turkish HTML until the client applies the translation.
const localeInitScript = `
  try {
    var l = localStorage.getItem('platelog_locale');
    if (l !== 'tr' && l !== 'en') {
      var n = (navigator.languages && navigator.languages[0]) || navigator.language || 'tr';
      l = /^tr\\b/i.test(n) ? 'tr' : 'en';
    }
    var d = document.documentElement;
    d.lang = l;
    if (l !== 'tr') {
      d.dataset.i18nPending = '1';
      setTimeout(function () { delete d.dataset.i18nPending; }, 3000);
    }
  } catch (e) {}
`;

const themeInitScript = `
  try {
    var t = localStorage.getItem('platelog_theme');
    var isDark = t === 'dark';
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    var color = isDark ? '#0b0d12' : '#f4f6fa';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', color);
  } catch (e) {
    document.documentElement.classList.remove('dark');
  }
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <link rel="manifest" href={withBasePath('/manifest.json')} crossOrigin="use-credentials" />
        <meta name="theme-color" content="#f4f6fa" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeInitScript }} />
        <title>PlateLog — Antrenman & Beslenme Takip</title>
      </head>
      <body className="min-h-screen bg-app text-fg antialiased transition-colors duration-150">
        <I18nProvider>
          <DialogProvider>
            <ProfileProvider>
              <ServiceWorkerRegistrar />
              <div className="mx-auto min-h-screen max-w-lg pb-24">
                <BrowserModeBanner />
                {children}
              </div>
              <BottomNav />
            </ProfileProvider>
          </DialogProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
