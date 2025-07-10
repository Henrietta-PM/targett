import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, Plus, Crown, Mail, DollarSign, UserCheck, UserX, Copy, Share2 } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import toast from 'react-hot-toast'

interface GroupMember {
  id: string
  user_id: string
  role: 'owner' | 'member'
  joined_at: string
  profile?: {
    full_name: string
    email: string
    avatar_url?: string
  }
}

interface GroupTripManagerProps {
  tripId: string
  tripTitle: string
  targetAmount: number
  currentAmount: number
  isOwner: boolean
  currency?: string
  onMemberUpdate: () => void
}

export const GroupTripManager: React.FC<GroupTripManagerProps> = ({
  tripId,
  tripTitle,
  targetAmount,
  currentAmount,
  isOwner,
  currency = 'NGN',
  onMemberUpdate
}) => {
  const [members, setMembers] = useState<GroupMember[]>([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [maxMembers, setMaxMembers] = useState(4)
  const [loading, setLoading] = useState(true)
  const [inviting, setInviting] = useState(false)
  const { user } = useAuth()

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
    fetchMembers()
  }, [tripId])

  const fetchMembers = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('group_members')
        .select(`
          *,
          profile:profiles(full_name, email, avatar_url)
        `)
        .eq('goal_id', tripId)
        .order('joined_at', { ascending: true })

      if (error) throw error
      setMembers(data as any || [])
    } catch (error) {
      console.error('Error fetching members:', error)
      toast.error('Failed to load group members')
    } finally {
      setLoading(false)
    }
  }

  const inviteMember = async () => {
    if (!inviteEmail || !isOwner) return

    setInviting(true)
    try {
      // Check if user exists
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', inviteEmail)
        .single()

      if (!existingUser) {
        toast.error('User not found. They need to create an account first.')
        return
      }

      // Check if already a member
      const { data: existingMember } = await supabase
        .from('group_members')
        .select('id')
        .eq('goal_id', tripId)
        .eq('user_id', existingUser.id)
        .single()

      if (existingMember) {
        toast.error('User is already a member of this trip')
        return
      }

      // Add member
      const { error } = await supabase
        .from('group_members')
        .insert({
          goal_id: tripId,
          user_id: existingUser.id,
          role: 'member'
        })

      if (error) throw error

      toast.success('Member invited successfully!')
      setInviteEmail('')
      fetchMembers()
      onMemberUpdate()
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setInviting(false)
    }
  }

  const removeMember = async (memberId: string, memberUserId: string) => {
    if (!isOwner || memberUserId === user?.id) return

    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('id', memberId)

      if (error) throw error

      toast.success('Member removed from trip')
      fetchMembers()
      onMemberUpdate()
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  const leaveTrip = async () => {
    if (isOwner) {
      toast.error('Trip owner cannot leave. Transfer ownership first.')
      return
    }

    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('goal_id', tripId)
        .eq('user_id', user?.id)

      if (error) throw error

      toast.success('Left trip successfully')
      onMemberUpdate()
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  const copyInviteLink = () => {
    const inviteLink = `${window.location.origin}/join-trip/${tripId}`
    navigator.clipboard.writeText(inviteLink)
    toast.success('Invite link copied to clipboard!')
  }

  const shareTrip = async () => {
    const shareData = {
      title: `Join my trip to ${tripTitle}`,
      text: `I'm planning a trip and would love for you to join! We're saving together to make it happen.`,
      url: `${window.location.origin}/join-trip/${tripId}`
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch (error) {
        copyInviteLink()
      }
    } else {
      copyInviteLink()
    }
  }

  const amountPerPerson = Math.ceil(targetAmount / Math.max(members.length, maxMembers))
  const savedPerPerson = Math.ceil(currentAmount / Math.max(members.length, 1))
  const myContribution = savedPerPerson
  
  // Calculate correct amounts for group trips
  const budgetPerPerson = targetAmount // This is the budget per person
  const totalGroupBudget = targetAmount * maxMembers // Total group target
  const actualTargetPerSlot = targetAmount // Each slot should show the actual per-person target

  if (loading) {
    return (
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded"></div>
              <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Group Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Users className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
              Group Trip Management
            </h3>
            <div className="text-xs sm:text-sm text-gray-600">
              {members.length} of {maxMembers} members
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="text-center p-3 sm:p-4 bg-purple-50 rounded-lg">
              <DollarSign className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600 mx-auto mb-2" />
              <div className="text-xs sm:text-sm text-purple-800">Per Person Target</div>
              <div className="text-lg sm:text-xl font-bold text-purple-900">
                {formatAmount(budgetPerPerson)}
                <div className="text-xs text-purple-600 mt-1">
                  Total Group: {formatAmount(totalGroupBudget)}
                </div>
              </div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-green-50 rounded-lg">
              <UserCheck className="h-4 w-4 sm:h-6 sm:w-6 text-green-600 mx-auto mb-2" />
              <div className="text-xs sm:text-sm text-green-800">My Contribution</div>
              <div className="text-lg sm:text-xl font-bold text-green-900">{formatAmount(myContribution)}</div>
            </div>
            <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg">
              <Users className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600 mx-auto mb-2" />
              <div className="text-xs sm:text-sm text-blue-800">Group Progress</div>
              <div className="text-lg sm:text-xl font-bold text-blue-900">
                {Math.round((currentAmount / totalGroupBudget) * 100)}%
              </div>
            </div>
          </div>

          {/* Max Members Selector (Owner Only) */}
          {isOwner && (
            <div className="mb-4 sm:mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Maximum Group Size
              </label>
              <select
                value={maxMembers}
                onChange={(e) => setMaxMembers(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
              >
                {[2, 3, 4, 5, 6, 8, 10].map(num => (
                  <option key={num} value={num}>{num} people</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Total group budget: {formatAmount(targetAmount * maxMembers)}
              </p>
            </div>
          )}

          {/* Invite Section (Owner Only) */}
          {isOwner && members.length < maxMembers && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Enter email to invite"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                />
                <Button
                  onClick={inviteMember}
                  isLoading={inviting}
                  disabled={!inviteEmail}
                  className="flex items-center gap-2 text-sm px-3 py-2"
                  size="sm"
                >
                  <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Invite</span>
                </Button>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={copyInviteLink}
                  className="flex-1 flex items-center justify-center gap-2 text-xs sm:text-sm px-2 py-2"
                  size="sm"
                >
                  <Copy className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Copy Invite Link</span>
                  <span className="sm:hidden">Copy Link</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={shareTrip}
                  className="flex-1 flex items-center justify-center gap-2 text-xs sm:text-sm px-2 py-2"
                  size="sm"
                >
                  <Share2 className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Share Trip</span>
                  <span className="sm:hidden">Share</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Members List */}
      <Card>
        <CardHeader>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">Trip Members</h3>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members.map((member) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    {member.profile?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 flex items-center gap-2 text-sm sm:text-base">
                      {member.profile?.full_name || 'Unknown User'}
                      {member.role === 'owner' && (
                        <Crown className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500" />
                      )}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">{member.profile?.email}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-xs sm:text-sm font-medium text-gray-900">
                      {formatAmount(savedPerPerson)}
                    </div>
                    <div className="text-xs text-gray-500">contributed</div>
                  </div>

                  {isOwner && member.user_id !== user?.id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeMember(member.id, member.user_id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 p-1"
                    >
                      <UserX className="h-3 w-3 sm:h-4 sm:w-4" />
                    </Button>
                  )}

                  {!isOwner && member.user_id === user?.id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={leaveTrip}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs px-2 py-1"
                    >
                      Leave
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}

            {/* Empty Slots */}
            {Array.from({ length: maxMembers - members.length }).map((_, index) => (
              <div
                key={`empty-${index}`}
                className="flex items-center justify-between p-3 border-2 border-dashed border-gray-300 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    <Plus className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-500 text-sm sm:text-base">Open Slot</div>
                    <div className="text-xs sm:text-sm text-gray-400">Waiting for member</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs sm:text-sm font-medium text-gray-500">
                    {formatAmount(actualTargetPerSlot)}
                  </div>
                  <div className="text-xs text-gray-400">target</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Group Savings Progress */}
      <Card>
        <CardHeader>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">Group Progress</h3>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {members.map((member) => {
              const memberProgress = (savedPerPerson / amountPerPerson) * 100
              return (
                <div key={member.id} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{member.profile?.full_name}</span>
                    <span>{Math.round(memberProgress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-violet-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(memberProgress, 100)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}