import React from 'react';

interface SkeletonLoaderProps {
  type?: 'card' | 'table' | 'list' | 'text' | 'avatar';
  count?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = 'card',
  count = 1,
  className = '',
}) => {
  const renderSkeleton = () => {
    switch (type) {
      case 'card':
        return (
          <div className={`card p-6 space-y-4 animate-pulse ${className}`}>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
          </div>
        );

      case 'table':
        return (
          <div className={`space-y-3 ${className}`}>
            <div className="h-12 bg-gray-100 dark:bg-gray-800 rounded animate-pulse"></div>
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="h-16 bg-gray-50 dark:bg-gray-800/50 rounded animate-pulse"></div>
            ))}
          </div>
        );

      case 'list':
        return (
          <div className={`space-y-3 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="flex items-center space-x-3 animate-pulse">
                <div className="h-10 w-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'text':
        return (
          <div className={`space-y-2 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            ))}
          </div>
        );

      case 'avatar':
        return (
          <div className={`h-12 w-12 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse ${className}`}></div>
        );

      default:
        return null;
    }
  };

  if (type === 'card' || type === 'avatar') {
    return <>{renderSkeleton()}</>;
  }

  return <>{renderSkeleton()}</>;
};

export default SkeletonLoader;
