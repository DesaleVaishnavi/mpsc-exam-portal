import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { formatTime } from '../utils/helpers';

const Timer = ({ duration, onTimeUp, isActive = true }) => {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, onTimeUp]);

  const getTimerColor = () => {
    const percentage = (timeLeft / duration) * 100;
    if (percentage <= 10) return 'text-red-600';
    if (percentage <= 25) return 'text-orange-500';
    return 'text-green-600';
  };

  return (
    <div className={`flex items-center space-x-2 font-mono text-lg font-bold ${getTimerColor()}`}>
      <Clock className="h-5 w-5" />
      <span>{formatTime(timeLeft)}</span>
    </div>
  );
};

export default Timer;