import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './services/insforge-remaining'
import App from './App.tsx'
import { AppErrorBoundary } from './components/common/AppErrorBoundary'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('SkillBarter service worker registration failed:', error);
    });
  });
}
