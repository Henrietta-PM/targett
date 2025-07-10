import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CreditCard, Banknote, Shield, Eye, EyeOff, RefreshCw } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import toast from 'react-hot-toast'

interface KudaBankAccount {
  accountNumber: string
  accountName: string
  balance: number
  isConnected: boolean
}

interface KudaBankIntegrationProps {
  onBalanceUpdate: (balance: number) => void
  onTransaction: (amount: number, type: 'credit' | 'debit', description: string) => void
  currency?: string
  showWithdraw?: boolean
}

export const KudaBankIntegration: React.FC<KudaBankIntegrationProps> = ({ 
  onBalanceUpdate, 
  onTransaction,
  currency = 'NGN',
  showWithdraw = true
}) => {
  const [account, setAccount] = useState<KudaBankAccount | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [showBalance, setShowBalance] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [transactions, setTransactions] = useState<Array<{
    id: string
    amount: number
    type: 'credit' | 'debit'
    description: string
    date: string
  }>>([])

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'NGN': '₦',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'CAD': 'C$',
      'AUD': 'A$',
      'JPY': '¥',
      'CNY': '¥'
    }
    return symbols[curr] || '₦'
  }

  const formatAmount = (amount: number) => {
    const symbol = getCurrencySymbol(currency)
    return `${symbol}${amount.toLocaleString()}`
  }

  useEffect(() => {
    // Check if user has already connected Kuda account
    const savedAccount = localStorage.getItem('kudaAccount')
    if (savedAccount) {
      setAccount(JSON.parse(savedAccount))
    }
  }, [])

  const connectKudaAccount = async () => {
    setIsConnecting(true)
    
    try {
      // In a real implementation, this would integrate with Kuda's Open Banking API
      // Documentation: https://kudabank.gitbook.io/kudabank/
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const mockAccount: KudaBankAccount = {
        accountNumber: '1234567890',
        accountName: 'John Doe',
        balance: 150000,
        isConnected: true
      }
      
      setAccount(mockAccount)
      localStorage.setItem('kudaAccount', JSON.stringify(mockAccount))
      onBalanceUpdate(mockAccount.balance)
      
      // Load mock transaction history
      const mockTransactions = [
        { id: '1', amount: 50000, type: 'credit' as const, description: 'Salary deposit', date: new Date().toISOString() },
        { id: '2', amount: 25000, type: 'debit' as const, description: 'Trip savings transfer', date: new Date(Date.now() - 86400000).toISOString() },
        { id: '3', amount: 100000, type: 'credit' as const, description: 'Freelance payment', date: new Date(Date.now() - 172800000).toISOString() }
      ]
      setTransactions(mockTransactions)
      
      toast.success('Kuda account connected successfully! 🎉')
    } catch (error) {
      toast.error('Failed to connect Kuda account. Please try again.')
    } finally {
      setIsConnecting(false)
    }
  }

  const disconnectAccount = () => {
    setAccount(null)
    localStorage.removeItem('kudaAccount')
    onBalanceUpdate(0)
    toast.success('Kuda account disconnected')
  }

  const refreshBalance = async () => {
    if (!account) return
    
    setIsRefreshing(true)
    
    try {
      // Simulate API call to refresh balance
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // Mock balance update
      const newBalance = account.balance + Math.floor(Math.random() * 10000) - 5000
      const updatedAccount = { ...account, balance: Math.max(0, newBalance) }
      
      setAccount(updatedAccount)
      localStorage.setItem('kudaAccount', JSON.stringify(updatedAccount))
      onBalanceUpdate(updatedAccount.balance)
      
      toast.success('Balance refreshed')
    } catch (error) {
      toast.error('Failed to refresh balance')
    } finally {
      setIsRefreshing(false)
    }
  }

  const simulateTransaction = (amount: number, type: 'credit' | 'debit', description: string) => {
    if (!account) return
    
    const newBalance = type === 'credit' 
      ? account.balance + amount 
      : account.balance - amount
    
    if (newBalance < 0 && type === 'debit') {
      toast.error('Insufficient funds')
      return
    }
    
    const updatedAccount = { ...account, balance: newBalance }
    setAccount(updatedAccount)
    localStorage.setItem('kudaAccount', JSON.stringify(updatedAccount))
    onBalanceUpdate(newBalance)
    onTransaction(amount, type, description)
    
    // Add to transaction history
    const newTransaction = {
      id: Date.now().toString(),
      amount,
      type,
      description,
      date: new Date().toISOString()
    }
    setTransactions(prev => [newTransaction, ...prev])
    
    toast.success(
      type === 'credit' 
        ? `${formatAmount(amount)} credited to your account`
        : `${formatAmount(amount)} debited from your account`
    )
  }

  if (!account) {
    return (
      <Card>
        <CardHeader>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Banknote className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
            Connect Kuda Bank Account
          </h3>
          <p className="text-gray-600 text-xs sm:text-sm">
            Link your Kuda account for seamless trip savings and automatic transactions
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-green-50 p-3 sm:p-4 rounded-lg border border-green-200">
              <h4 className="font-medium text-green-900 mb-2 text-sm sm:text-base">Why Connect Kuda?</h4>
              <ul className="text-xs sm:text-sm text-green-800 space-y-1">
                <li>• Real-time balance updates</li>
                <li>• Automatic savings transfers</li>
                <li>• Instant trip fund deposits</li>
                <li>• Secure bank-level encryption</li>
                <li>• Track all trip-related expenses</li>
              </ul>
            </div>
            
            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2 text-sm sm:text-base">
                <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
                Security & Privacy
              </h4>
              <ul className="text-xs sm:text-sm text-blue-800 space-y-1">
                <li>• Read-only access to account balance</li>
                <li>• No storage of sensitive banking data</li>
                <li>• Encrypted API connections</li>
                <li>• Disconnect anytime</li>
              </ul>
            </div>
            
            <Button
              onClick={connectKudaAccount}
              isLoading={isConnecting}
              className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-sm"
            >
              {isConnecting ? 'Connecting...' : 'Connect Kuda Account'}
            </Button>
            
            <p className="text-xs text-gray-500 text-center">
              By connecting, you agree to our Terms of Service and Privacy Policy
            </p>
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
            <Banknote className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
            Kuda Account
          </h3>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={refreshBalance}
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
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-3 sm:p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs sm:text-sm opacity-90">Account Balance</span>
              <div className="w-6 h-3 sm:w-8 sm:h-5 bg-white/20 rounded"></div>
            </div>
            <div className="text-xl sm:text-2xl font-bold">
              {showBalance ? formatAmount(account.balance) : `${getCurrencySymbol(currency)}••••••`}
            </div>
            <div className="text-xs sm:text-sm opacity-90 mt-1">
              {account.accountName} • {account.accountNumber}
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <Button
              onClick={() => simulateTransaction(50000, 'credit', 'Salary deposit')}
              variant="outline"
              className="border-black text-black hover:bg-gray-50 text-xs sm:text-sm px-2 py-2"
              size="sm"
            >
              + Add {formatAmount(50000)}
            </Button>
            {showWithdraw && (
              <Button
                onClick={() => simulateTransaction(25000, 'debit', 'Trip savings transfer')}
                variant="outline"
                className="border-black text-black hover:bg-gray-50 text-xs sm:text-sm px-2 py-2"
                size="sm"
              >
                - Transfer {formatAmount(25000)}
              </Button>
            )}
            {!showWithdraw && (
              <div className="p-2 text-center">
                <p className="text-xs text-gray-500">Withdrawals disabled</p>
              </div>
            )}
          </div>
          
          <div className="pt-3 sm:pt-4 border-t border-gray-200">
            {/* Transaction History */}
            <div className="mb-4">
              <h4 className="font-medium text-gray-900 mb-3 text-sm">Recent Transactions</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {transactions.length === 0 ? (
                  <p className="text-gray-500 text-xs">No transactions yet</p>
                ) : (
                  transactions.slice(0, 5).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                      <div>
                        <p className="font-medium text-gray-900">{transaction.description}</p>
                        <p className="text-gray-500">{new Date(transaction.date).toLocaleDateString()}</p>
                      </div>
                      <div className={`font-semibold ${
                        transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'credit' ? '+' : '-'}{formatAmount(transaction.amount)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            {/* Account Details for Deposits */}
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2 text-sm">Account Details for Deposits</h4>
              <div className="text-xs text-blue-800 space-y-1">
                <div className="flex justify-between">
                  <span>Account Number:</span>
                  <span className="font-mono select-all cursor-pointer" onClick={() => {
                    navigator.clipboard.writeText(account.accountNumber)
                    toast.success('Account number copied!')
                  }}>{account.accountNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Account Name:</span>
                  <span className="select-all cursor-pointer" onClick={() => {
                    navigator.clipboard.writeText(account.accountName)
                    toast.success('Account name copied!')
                  }}>{account.accountName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bank:</span>
                  <span>Kuda Microfinance Bank</span>
                </div>
              </div>
              <p className="text-xs text-blue-600 mt-2">Click on account details to copy</p>
            </div>
            
            <Button
              onClick={disconnectAccount}
              variant="ghost"
              size="sm"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs sm:text-sm"
            >
              Disconnect Account
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}