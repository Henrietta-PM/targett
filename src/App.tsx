import React from 'react'
import { Toaster } from 'react-hot-toast'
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
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center gap-8">
                  <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <span className="text-2xl">✈️</span>
                    Targett
                  </h1>
                </div>
              </div>
              
              {/* Tab Navigation - Below Header */}
              <div className="border-t border-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex space-x-8 overflow-x-auto">
                    <button
                      onClick={() => setCurrentPage('dashboard')}
                      className={`px-3 py-4 text-sm font-medium whitespace-nowrap border-b-2 ${
                        currentPage === 'dashboard'
                          ? 'text-purple-600 border-b-2 border-purple-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      My Trips
                    </button>
                    <button
                      onClick={() => setCurrentPage('explore')}
                      className={`px-3 py-4 text-sm font-medium whitespace-nowrap border-b-2 ${
                        currentPage === 'explore'
                          ? 'text-purple-600 border-b-2 border-purple-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Explore
                    </button>
                  </div>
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
    )
  }
}