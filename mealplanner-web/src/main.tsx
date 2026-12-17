import { createRoot } from 'react-dom/client'
import './index.css'
import { Routing } from './app/router/Routing.tsx'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <Routing />
    </BrowserRouter>
  </QueryClientProvider>,
)
