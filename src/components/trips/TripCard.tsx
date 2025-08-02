import React from 'react';
import { MapPin, Calendar, Users, DollarSign, Target, Crown, UserCheck, Clock } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { ProgressRing } from '../ui/ProgressRing';

type Database = {
  public: {
    Tables: {
      goals: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description?: string;
          target_amount: number;
          current_amount: number;
          goal_type: 'solo' | 'group' | 'agency';
          category: string;
          target_date?: string;
          status: 'active' | 'completed' | 'paused';
          auto_save_amount?: number;
          auto_save_frequency?: 'daily' | 'weekly' | 'monthly';
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
};

interface TripCardProps {
  trip: Database['public']['Tables']['goals']['Row'];
  currency: string;
  memberCount?: number;
  onViewDetails?: (trip: Database['public']['Tables']['goals']['Row']) => void;
  onAddFunds?: (trip: Database['public']['Tables']['goals']['Row']) => void;
  onClick?: (trip: Database['public']['Tables']['goals']['Row']) => void;
  isFullyFunded?: boolean;
  isCompleted?: boolean;
  duration?: number;
}

export const TripCard: React.FC<TripCardProps> = ({
  trip,
  currency,
  memberCount,
  onViewDetails,
  onAddFunds,
  onClick,
  isFullyFunded = false,
  isCompleted = false,
  duration,
}) => {
  const {
    id,
    title,
    description,
    target_amount: targetAmount,
    current_amount: currentAmount,
    goal_type: goalType,
    category,
    target_date: targetDate,
    status,
  } = trip;

  const getCurrencySymbol = (currency: string): string => {
    const symbols: { [key: string]: string } = {
      USD: '$',
      EUR: '€',
      GBP: '£',
      NGN: '₦',
      JPY: '¥',
      CAD: 'C$',
      AUD: 'A$',
    };
    return symbols[currency] || currency;
  };

  const formatAmount = (amount: number | undefined | null): string => {
    if (amount === undefined || amount === null) {
      return '0';
    }
    const symbol = getCurrencySymbol(currency);
    return `${symbol}${amount.toLocaleString()}`;
  };

  const safeCurrentAmount = currentAmount || 0;
  const safeTargetAmount = targetAmount || 0;
  const progress = safeTargetAmount > 0 ? (safeCurrentAmount / safeTargetAmount) * 100 : 0;
  const remainingAmount = Math.max(0, safeTargetAmount - safeCurrentAmount);
  
  // Extract duration from trip description or use provided duration
  const getTripDuration = () => {
    if (duration) return duration;
    if (trip.description) {
      const durationMatch = trip.description.match(/(\d+)\s*days?/i);
      if (durationMatch) {
        return parseInt(durationMatch[1]);
      }
    }
    return null;
  };
  
  const tripDuration = getTripDuration();
  
  // Calculate days until target date
  const getDaysUntilTarget = () => {
    if (!targetDate) return null;
    const today = new Date();
    const target = new Date(targetDate);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };
  
  const daysUntilTarget = getDaysUntilTarget();

  const getDestinationImage = (category: string) => {
    const images: { [key: string]: string } = {
      'London': 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Paris': 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Dubai': 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400',
      'New York': 'https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Tokyo': 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Bangkok': 'https://images.pexels.com/photos/1007426/pexels-photo-1007426.jpeg?auto=compress&cs=tinysrgb&w=400',
      'default': 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400'
    };
    
    const key = Object.keys(images).find(k => category.toLowerCase().includes(k.toLowerCase()));
    return images[key || 'default'];
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'paused':
        return 'text-yellow-600 bg-yellow-100';
      default:
        return 'text-blue-600 bg-blue-100';
    }
  };

  const getGoalTypeIcon = () => {
    switch (goalType) {
      case 'group':
        return <Users className="w-4 h-4 text-blue-600" />;
      case 'agency':
        return <Crown className="w-4 h-4 text-purple-600" />;
      default:
        return <UserCheck className="w-4 h-4 text-green-600" />;
    }
  };

  const getGoalTypeLabel = () => {
    switch (goalType) {
      case 'group':
        return 'Group Trip';
      case 'agency':
        return 'Guided Tour';
      default:
        return 'Solo Trip';
    }
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
      {/* Card Header with Image */}
      <div className="relative h-48">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${getDestinationImage(category)})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </div>
        
        {/* Goal Type Badge */}
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 flex items-center gap-1">
          {getGoalTypeIcon()}
          <span className="text-xs font-medium">{getGoalTypeLabel()}</span>
        </div>
        
        {/* Status Badge */}
        <div className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor()}`}>
          {status}
        </div>
        
        {/* Location */}
        <div className="absolute bottom-3 left-3 text-white">
          <h3 className="font-bold text-lg mb-1">{category}</h3>
          <p className="text-sm opacity-90">{title}</p>
        </div>
        
        {/* Progress Ring */}
        <div className="absolute bottom-3 right-3">
          <ProgressRing 
            progress={progress} 
            size={50}
            strokeWidth={3}
            className="flex-shrink-0"
          >
            <div className="text-xs font-bold text-white">
              {Math.round(progress)}%
            </div>
          </ProgressRing>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-6">
        {description && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">
            {description}
          </p>
        )}

        <div className="space-y-3 min-h-[120px] flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <DollarSign className="w-4 h-4" />
                <span>
                  {formatAmount(safeCurrentAmount)} / {formatAmount(safeTargetAmount)}
                </span>
              </div>
              {remainingAmount > 0 && (
                <span className="text-sm text-gray-500">
                  <span className="font-extrabold text-lg text-gray-900">{formatAmount(remainingAmount)}</span> to go
                </span>
              )}
            </div>

            {targetDate && (
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>
                  Target: {new Date(targetDate).toLocaleDateString()}
                  {daysUntilTarget !== null && (
                    <span className="ml-2 font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full text-xs">
                      <strong>({daysUntilTarget} days to go)</strong>
                    </span>
                  )}
                </span>
              </div>
            )}

            {/* Move duration to more visible location - right after target date */}
            {tripDuration && (
              <div className="flex items-center gap-1 text-sm font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                <Clock className="w-4 h-4" />
                <span>{tripDuration} day{tripDuration !== 1 ? 's' : ''}</span>
              </div>
            )}

            {goalType !== 'solo' && memberCount && (
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <Users className="w-4 h-4" />
                <span>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (onViewDetails) {
                  onViewDetails(trip);
                } else if (onClick) {
                  onClick(trip);
                }
              }}
              className="flex-1 border-black text-black hover:bg-gray-50"
            >
              View Details
            </Button>
            {status === 'active' && !isCompleted && (
              <Button
                size="sm"
                onClick={() => {
                  if (onAddFunds) {
                    onAddFunds(trip);
                  } else if (onClick) {
                    onClick(trip);
                  }
                }}
                className="flex-1 bg-black hover:bg-gray-800 text-white"
              >
                {isFullyFunded ? 'Cross Checklist' : 'Add Funds'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};