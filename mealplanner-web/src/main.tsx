import { createRoot } from 'react-dom/client'
import './index.css'
import { Routing } from './app/router/Routing.tsx'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './features/auth/context/AuthContext.tsx'
import { configureHttpClient } from './shared/api/configureHttpClient.ts'
import { installAuthHeaderInterceptor } from './features/auth/api/authHeaderInterceptor.ts'

configureHttpClient()
installAuthHeaderInterceptor()

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <BrowserRouter>
        <Routing />
      </BrowserRouter>
    </AuthProvider>
  </QueryClientProvider>,
)
