import { createRoot } from 'react-dom/client'
import './index.css'
import { Routing } from './app/router/Routing.tsx'
import { BrowserRouter } from 'react-router-dom'
import { ProjectNoticeBanner } from './layouts/components/ProjectNoticeBanner/ProjectNoticeBanner.tsx'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routing />
    <ProjectNoticeBanner />
  </BrowserRouter>,
)
