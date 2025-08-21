import React from 'react';
import { Calendar, MapPin, Users, DollarSign } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { ProgressRing } from '../ui/ProgressRing';

interface Trip {
  id: string;
  title: string;
  description?: string;
  destination: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  goal_type: 'solo' | 'group' | 'agency';
  status: 'active' | 'completed' | 'paused';
  category: string;
}

interface TripCardProps {
  trip: Trip;
  onViewDetails: (trip: Trip) => void;
  onAddFunds: (trip: Trip) => void;
  currency?: string;
  isFullyFunded?: boolean;
  isCompleted?: boolean;
  duration?: string;
}

export function TripCard({ 
  trip, 
  onViewDetails, 
  onAddFunds, 
  currency = 'USD',
  isFullyFunded = false,
  isCompleted = false,
  duration 
}: TripCardProps) {
  const progress = (trip.current_amount / trip.target_amount) * 100;
  const remainingAmount = trip.target_amount - trip.current_amount;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Card className="p-6 hover:shadow-lg transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">{trip.title}</h3>
          <div className="flex items-center text-gray-600 mb-2">
            <MapPin className="w-4 h-4 mr-2" />
            <span className="text-sm">{trip.destination}</span>
          </div>
          {trip.description && (
            <p className="text-gray-600 text-sm mb-3 line-clamp-2">{trip.description}</p>
          )}
        </div>
        <div className="ml-4">
          <ProgressRing 
            progress={progress} 
            size={60}
            strokeWidth={4}
            className="text-blue-600"
          />
        </div>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Progress</span>
          <span className="text-sm font-medium">{Math.round(progress)}%</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Saved</span>
          <span className="text-sm font-medium">{formatCurrency(trip.current_amount)}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Target</span>
          <span className="text-sm font-medium">{formatCurrency(trip.target_amount)}</span>
        </div>

        {remainingAmount > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Remaining</span>
            <span className="text-sm font-medium text-orange-600">
              {formatCurrency(remainingAmount)}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4 text-xs text-gray-500">
          {trip.goal_type !== 'solo' && (
            <div className="flex items-center">
              <Users className="w-3 h-3 mr-1" />
              <span className="capitalize">{trip.goal_type}</span>
            </div>
          )}
          {trip.target_date && (
            <div className="flex items-center">
              <Calendar className="w-3 h-3 mr-1" />
              <span>{formatDate(trip.target_date)}</span>
            </div>
          )}
          {duration && (
            <div className="flex items-center">
              <span>{duration}</span>
            </div>
          )}
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          trip.status === 'completed' 
            ? 'bg-green-100 text-green-800'
            : trip.status === 'paused'
            ? 'bg-yellow-100 text-yellow-800'
            : 'bg-blue-100 text-blue-800'
        }`}>
          {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
        </span>
      </div>

      <div className="flex space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(trip)}
          className="flex-1"
        >
          View Details
        </Button>
        {!isCompleted && !isFullyFunded && (
          <Button
            size="sm"
            onClick={() => onAddFunds(trip)}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            <DollarSign className="w-4 h-4 mr-1" />
            Add Funds
          </Button>
        )}
      </div>
    </Card>
  );
}