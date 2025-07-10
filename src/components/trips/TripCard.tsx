import React from 'react';
import { MapPin, Calendar, Users, DollarSign, Target } from 'lucide-react';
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
  onViewDetails: (id: string) => void;
  onAddFunds: (id: string) => void;
}

export const TripCard: React.FC<TripCardProps> = ({
  trip,
  currency,
  memberCount,
  onViewDetails,
  onAddFunds,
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
        return <Users className="w-4 h-4" />;
      case 'agency':
        return <Target className="w-4 h-4" />;
      default:
        return <MapPin className="w-4 h-4" />;
    }
  };

  return (
    <Card className="p-6 hover:shadow-lg transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            {getGoalTypeIcon()}
            <h3 className="text-lg font-semibold text-gray-900 truncate">
              {title}
            </h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor()}`}>
              {status}
            </span>
          </div>
          {description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {description}
            </p>
          )}
        </div>
        <ProgressRing 
          progress={progress} 
          size={60}
          strokeWidth={4}
          className="flex-shrink-0 ml-4"
        >
          <div className="text-xs font-bold text-purple-600">
            {Math.round(progress)}%
          </div>
        </ProgressRing>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Progress</span>
          <span className="font-medium text-gray-900">
            {Math.round(progress)}%
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <DollarSign className="w-4 h-4" />
            <span>
              {formatAmount(safeCurrentAmount)} / {formatAmount(safeTargetAmount)}
            </span>
          </div>
          {remainingAmount > 0 && (
            <span className="text-sm text-gray-500">
              {formatAmount(remainingAmount)} to go
            </span>
          )}
        </div>

        {targetDate && (
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <Calendar className="w-4 h-4" />
            <span>Target: {new Date(targetDate).toLocaleDateString()}</span>
          </div>
        )}

        {goalType !== 'solo' && memberCount && (
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <Users className="w-4 h-4" />
            <span>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewDetails(id)}
            className="flex-1"
          >
            View Details
          </Button>
          {status === 'active' && (
            <Button
              size="sm"
              onClick={() => onAddFunds(id)}
              className="flex-1"
            >
              Add Funds
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};