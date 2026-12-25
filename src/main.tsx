import '@fontsource-variable/figtree/index.css'
import '@fontsource-variable/gabarito/index.css'
import './index.css'
import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { LockGate } from './ui/LockGate'
import { startTheme } from './ui/theme'
import { ToastProvider } from './ui/Toast'

startTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <LockGate>
            <App />
          </LockGate>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>,
)
