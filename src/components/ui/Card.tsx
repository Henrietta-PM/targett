import React from 'react'
import { clsx } from 'clsx'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean
}

export const Card: React.FC<CardProps> = ({ 
  className, 
  hover = false, 
  children, 
  ...props 
}) => {
  return (
    <div
      className={clsx(
        'bg-white rounded-xl shadow-lg border border-gray-100',
        {
          'hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer': hover,
        },
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ 
  className, 
  children, 
  ...props 
}) => {
  return (
    <div className={clsx('p-6 pb-4', className)} {...props}>
      {children}
    </div>
  )
}

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ 
  className, 
  children, 
  ...props 
}) => {
  return (
    <div className={clsx('p-6 pt-0', className)} {...props}>
      {children}
    </div>
  )
}
export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ 
  className, 
  children, 
  ...props 
}) => {
  return (
    <h2 className={clsx('text-xl font-semibold text-gray-900', className)} {...props}>
      {children}
    </h2>
  )
}