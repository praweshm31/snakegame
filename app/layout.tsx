import type {Metadata} from 'next';
import {Silkscreen, IBM_Plex_Mono} from 'next/font/google';
import './globals.css';

const silkscreen = Silkscreen({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-arcade',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "VIPER '84 — Retro Arcade Snake",
  description:
    'Play classic retro CRT arcade Snake in your browser with HTML5 Canvas graphics, chiptune sound effects, multiple arcade modes, and local high score tracking.',
  openGraph: {
    title: "VIPER '84 — Retro Arcade Snake",
    description:
      'Play classic retro CRT arcade Snake in your browser with HTML5 Canvas graphics, chiptune sound effects, multiple arcade modes, and local high score tracking.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "VIPER '84 — Retro Arcade Snake",
    description:
      'Play classic retro CRT arcade Snake in your browser with HTML5 Canvas graphics, chiptune sound effects, multiple arcade modes, and local high score tracking.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${silkscreen.variable} ${ibmPlexMono.variable}`}>
      <body
        suppressHydrationWarning
        className="bg-[#0B0E0D] text-[#ECF4E8] antialiased selection:bg-[#4ADE80]/30 selection:text-[#ECF4E8] overflow-hidden"
      >
        {children}
      </body>
    </html>
  );
}
