import React, { useState, useEffect } from 'react';

export default function CountDownTimer() {
  const [timeLeft, setTimeLeft] = useState({
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0); // Next midnight

      const difference = midnight - now;

      if (difference > 0) {
        setTimeLeft({
          hours: Math.floor(difference / (1000 * 60 * 60)),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num) => String(num).padStart(2, '0');

  return (
    <div className="flex items-center gap-2">
      <div className="flex h-10 w-10 flex-col items-center justify-center rounded bg-primary text-cream-light font-bold">
        <span>{formatNumber(timeLeft.hours)}</span>
      </div>
      <span className="font-bold text-primary">:</span>
      <div className="flex h-10 w-10 flex-col items-center justify-center rounded bg-primary text-cream-light font-bold">
        <span>{formatNumber(timeLeft.minutes)}</span>
      </div>
      <span className="font-bold text-primary">:</span>
      <div className="flex h-10 w-10 flex-col items-center justify-center rounded bg-primary text-cream-light font-bold">
        <span>{formatNumber(timeLeft.seconds)}</span>
      </div>
    </div>
  );
}
