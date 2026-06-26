import React from 'react';
import { Star } from 'lucide-react';

export default function Ratings({ rating = 0, size = 16, className = '' }) {
  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const fillValue = star <= Math.round(rating) ? '#D4AF37' : 'none';
        const strokeColor = star <= Math.round(rating) ? '#D4AF37' : '#CCCCCC';
        return (
          <Star
            key={star}
            size={size}
            fill={fillValue}
            stroke={strokeColor}
            className="shrink-0"
          />
        );
      })}
    </div>
  );
}
