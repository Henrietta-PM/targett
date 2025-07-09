import React from 'react'
import { Toaster } from 'react-hot-toast'
import { Button } from './components/ui/Button'
import { AuthForm } from './components/auth/AuthForm'
import { Dashboard } from './components/dashboard/Dashboard'
import { ExplorePage } from './components/dashboard/ExplorePage'
import { useAuth } from './hooks/useAuth'

function App() {
  const { user, loading } = useAuth()
  const [currentPage, setCurrentPage] = React.useState<'dashboard' | 'explore'>('dashboard')

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-violet-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Targett...</p>
        </div>
      </div>
    )
  }

  if (user) {
    return (
      <>
        <div className="min-h-screen">
          {/* Navigation */}
          <nav className="bg-white shadow-sm border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16 lg:h-20">
                <div className="flex items-center gap-4 lg:gap-8">
                  <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <span className="text-2xl">✈️</span>
                    Targett
                  </h1>
                  <div className="hidden lg:block">
                    <p className="text-gray-600">Welcome back, {user?.user_metadata?.full_name || 'Traveler'}!</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-4">
                  <Button
                    onClick={() => setCurrentPage('dashboard')}
                    variant={currentPage === 'dashboard' ? 'primary' : 'ghost'}
                    size="sm"
                    className="text-xs sm:text-sm"
                  >
                    My Trips
                  </Button>
                  <Button
                    onClick={() => setCurrentPage('explore')}
                    variant={currentPage === 'explore' ? 'primary' : 'ghost'}
                    size="sm"
                    className="text-xs sm:text-sm"
                  >
                    Explore
                  </Button>
                </div>
              </div>
            </div>
          </nav>

          {/* Page Content */}
          {currentPage === 'dashboard' ? <Dashboard /> : <ExplorePage />}
        </div>
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#374151',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            },
            success: {
              iconTheme: {
                primary: '#9333ea',
                secondary: '#fff',
              },
            },
          }}
        />
      </>
    )
  }
  return (
    <>
      <AuthForm />
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#374151',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          },
          success: {
            iconTheme: {
              primary: '#9333ea',
              secondary: '#fff',
            },
          },
        }}
      />
    </>
  )
}

export default App