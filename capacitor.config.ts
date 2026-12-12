import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Capacitor wraps the existing Vite/React web build (`dist/`).
 * The web UI remains the source of truth — no native business-logic fork.
 *
 * Local native tooling (no paid Apple/Google developer account required to open
 * or run on a simulator/emulator):
 * - Android: Android Studio + SDK + an AVD or USB device with USB debugging
 * - iOS: macOS + Xcode (Simulator works without a paid Apple Developer account)
 */
const config: CapacitorConfig = {
  appId: 'com.chessopeningsgym.app',
  appName: 'Chess Openings Gym',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
}

export default config
