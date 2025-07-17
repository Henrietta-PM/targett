import React from 'react'
import { Toaster, toast } from 'react-hot-toast'
import { Button } from './components/ui/Button'
import { AuthForm } from './components/auth/AuthForm'
import { Dashboard } from './components/dashboard/Dashboard'
import { ExplorePage } from './components/dashboard/ExplorePage'
import { useAuth } from './hooks/useAuth'

function App() {
  const { user, loading } = useAuth()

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
        <Dashboard />
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#374151',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
              paddingRight: '40px'
            },
            success: {
              iconTheme: {
                primary: '#9333ea',
                secondary: '#fff',
              },
            },
          }}
        >
          {(t) => (
            <div className="relative bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-md">
              <div className="pr-8">{t.message}</div>
              <button
                onClick={() => toast.dismiss(t.id)}
                className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-xl leading-none w-6 h-6 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          )}
        </Toaster>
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
            paddingRight: '40px'
          },
          success: {
            iconTheme: {
              primary: '#9333ea',
              secondary: '#fff',
            },
          },
        }}
      >
        {(t) => (
          <div className="relative bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-md">
            <div className="pr-8">{t.message}</div>
            <button
              onClick={() => toast.dismiss(t.id)}
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-xl leading-none w-6 h-6 flex items-center justify-center"
            >
              ×
            </button>
          </div>
        )}
      </Toaster>
    </>
  )
}

export default App