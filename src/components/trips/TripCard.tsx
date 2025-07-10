import React from 'react';
import { MapPin, Calendar, Users, DollarSign, Target } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { ProgressRing } from '../ui/ProgressRing';

interface TripCardProps {
  id: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  goalType: 'solo' | 'group' | 'agency';
  category: string;
  targetDate?: string;
  status: 'active' | 'completed' | 'paused';
  memberCount?: number;
  onViewDetails: (id: string) => void;
  onAddFunds: (id: string) => void;
}

export const TripCard: React.FC<TripCardProps> = ({
  id,
  title,
  description,
  targetAmount,
  currentAmount,
  goalType,
  category,
  targetDate,
  status,
  memberCount,
  onViewDetails,
  onAddFunds,
}) => {
  const progress = (currentAmount / targetAmount) * 100;
  const remainingAmount = targetAmount - currentAmount;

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
        />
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
              ${currentAmount.toLocaleString()} / ${targetAmount.toLocaleString()}
            </span>
          </div>
          {remainingAmount > 0 && (
            <span className="text-sm text-gray-500">
              ${remainingAmount.toLocaleString()} to go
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