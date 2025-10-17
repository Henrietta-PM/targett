import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Wallet, CreditCard, RefreshCw, Eye, EyeOff, TrendingUp } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import toast from 'react-hot-toast'
import { useAuth } from '../../hooks/useAuth'

interface WalletData {
  id: string
  balance: number
  created_at: string
  updated_at: string
}

interface Transaction {
  id: string
  amount: number
  reference: string
  status: string
  payment_method: string
  created_at: string
}

interface PaystackWalletProps {
  onBalanceUpdate?: (balance: number) => void
  currency?: string
  showTopUp?: boolean
}

export const PaystackWallet: React.FC<PaystackWalletProps> = ({
  onBalanceUpdate,
  currency = 'NGN',
  showTopUp = true
}) => {
  const { user } = useAuth()
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showBalance, setShowBalance] = useState(true)
  const [topUpAmount, setTopUpAmount] = useState('')

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'NGN': '₦',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
    }
    return symbols[curr] || '₦'
  }

  const formatAmount = (amount: number) => {
    const symbol = getCurrencySymbol(currency)
    return `${symbol}${amount.toLocaleString()}`
  }

  const fetchWallet = async () => {
    if (!user?.id) return

    setIsRefreshing(true)
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const response = await fetch(
        `${supabaseUrl}/functions/v1/wallet-fetch?user_id=${user.id}`,
        {
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
        }
      )

      if (!response.ok) {
        throw new Error('Failed to fetch wallet')
      }

      const data = await response.json()
      setWallet(data.wallet)
      setTransactions(data.transactions)

      if (onBalanceUpdate) {
        onBalanceUpdate(data.wallet.balance)
      }
    } catch (error) {
      console.error('Error fetching wallet:', error)
      toast.error('Failed to fetch wallet details')
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    fetchWallet()
  }, [user?.id])

  const handleTopUp = async () => {
    if (!user?.id) {
      toast.error('Please log in to top up your wallet')
      return
    }

    const amount = parseFloat(topUpAmount)
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    setIsLoading(true)
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const response = await fetch(
        `${supabaseUrl}/functions/v1/wallet-initiate-payment`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_id: user.id,
            amount: amount,
          }),
        }
      )

      if (!response.ok) {
        throw new Error('Failed to initiate payment')
      }

      const data = await response.json()

      if (data.authorization_url) {
        window.location.href = data.authorization_url
      } else {
        toast.error('Failed to get payment URL')
      }
    } catch (error) {
      console.error('Error initiating payment:', error)
      toast.error('Failed to initiate payment')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const reference = urlParams.get('reference')

    if (reference) {
      verifyPayment(reference)
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  const verifyPayment = async (reference: string) => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

      const response = await fetch(
        `${supabaseUrl}/functions/v1/wallet-verify-payment?reference=${reference}`,
        {
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error('Payment verification failed')
      }

      const data = await response.json()

      if (data.status === 'success') {
        toast.success(`Payment successful! ${formatAmount(data.amount)} added to your wallet`)
        fetchWallet()
      }
    } catch (error) {
      console.error('Error verifying payment:', error)
      toast.error('Failed to verify payment')
    }
  }

  if (!wallet) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Wallet className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
            Your Wallet
          </h3>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchWallet}
              isLoading={isRefreshing}
              className="p-1 sm:p-2"
            >
              <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowBalance(!showBalance)}
              className="p-1 sm:p-2"
            >
              {showBalance ? <EyeOff className="h-3 w-3 sm:h-4 sm:w-4" /> : <Eye className="h-3 w-3 sm:h-4 sm:w-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-4 sm:p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs sm:text-sm opacity-90">Available Balance</span>
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 opacity-80" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold mb-1">
              {showBalance ? formatAmount(wallet.balance) : `${getCurrencySymbol(currency)}••••••`}
            </div>
            <div className="text-xs opacity-75">
              Last updated: {new Date(wallet.updated_at).toLocaleDateString()}
            </div>
          </div>

          {showTopUp && (
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900 text-sm">Top Up Wallet</h4>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
                <Button
                  onClick={handleTopUp}
                  isLoading={isLoading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-sm"
                >
                  <CreditCard className="h-4 w-4 mr-1" />
                  Pay
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                Secure payment powered by Paystack
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-gray-200">
            <h4 className="font-medium text-gray-900 mb-3 text-sm">Recent Transactions</h4>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {transactions.length === 0 ? (
                <p className="text-gray-500 text-xs">No transactions yet</p>
              ) : (
                transactions.map((transaction) => (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-xs"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {transaction.payment_method || 'Card Payment'}
                      </p>
                      <p className="text-gray-500 text-xs">
                        {new Date(transaction.created_at).toLocaleDateString()} • {transaction.reference}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-emerald-600">
                        +{formatAmount(transaction.amount)}
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs ${
                        transaction.status === 'success'
                          ? 'bg-emerald-100 text-emerald-700'
                          : transaction.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {transaction.status}
                      </span>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
