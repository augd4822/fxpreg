export const metadata = {
  title: 'FinxaPay',
  description: 'FinxaPay — Secure banking, USD accounts, and online payment services for freelancers and businesses.',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap"
        />
        <link rel="stylesheet" href="/css/layout.css" />
        <style dangerouslySetInnerHTML={{ __html: 'html,body{background:#f8fafc}' }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
