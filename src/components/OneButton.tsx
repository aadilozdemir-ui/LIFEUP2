import { useState, useRef, useEffect } from 'react';

interface OneButtonProps {
  label: string;
  onTap: () => void;
  onLongPress?: () => void;
  mode: 'idle' | 'timer' | 'complete' | 'select' | 'confirming' | 'confirmed';
  disabled?: boolean;
  longPressDuration?: number; // in milliseconds
  showProgress?: boolean;
  progress?: number; // 0-1
}

export const OneButton: React.FC<OneButtonProps> = ({
  label,
  onTap,
  onLongPress,
  mode,
  disabled = false,
  longPressDuration = 3000,
  showProgress = false,
  progress = 0,
}) => {
  const [isPressing, setIsPressing] = useState(false);
  const [longPressProgress, setLongPressProgress] = useState(0);
  const pressTimerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (disabled) return;

    if (onLongPress && (mode === 'select' || mode === 'confirming')) {
      setIsPressing(true);
      startTimeRef.current = Date.now();
      
      // Start progress animation
      progressTimerRef.current = window.setInterval(() => {
        if (startTimeRef.current) {
          const elapsed = Date.now() - startTimeRef.current;
          const progressValue = Math.min(elapsed / longPressDuration, 1);
          setLongPressProgress(progressValue);
          
          if (progressValue >= 1) {
            // Long press completed
            if (progressTimerRef.current) {
              clearInterval(progressTimerRef.current);
              progressTimerRef.current = null;
            }
            if (pressTimerRef.current) {
              clearTimeout(pressTimerRef.current);
              pressTimerRef.current = null;
            }
            setIsPressing(false);
            setLongPressProgress(0);
            onLongPress();
          }
        }
      }, 16); // ~60fps
    }
  };

  const handleEnd = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    
    if (isPressing) {
      // Was pressing but didn't complete long press
      setIsPressing(false);
      setLongPressProgress(0);
      
      // If it was a quick tap and not a long press attempt, trigger tap
      if (startTimeRef.current && Date.now() - startTimeRef.current < 300) {
        onTap();
      }
    } else if (!disabled && mode !== 'timer') {
      // Normal tap (not in long press mode)
      onTap();
    }
    
    startTimeRef.current = null;
  };

  const handleLeave = () => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    setIsPressing(false);
    setLongPressProgress(0);
    startTimeRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
      }
      if (pressTimerRef.current) {
        clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  const getButtonClasses = () => {
    const base = 'fixed left-1/2 transform -translate-x-1/2 bottom-4 w-32 h-32 sm:w-32 sm:h-32 rounded-full font-bold text-lg shadow-lg transition-all duration-200 flex items-center justify-center z-50';
    
    if (disabled || mode === 'timer') {
      return `${base} bg-gray-400 text-gray-600 cursor-not-allowed`;
    }
    
    if (mode === 'complete') {
      return `${base} bg-gradient-to-br from-green-400 to-green-600 text-white hover:from-green-500 hover:to-green-700 active:scale-95`;
    }
    
    if (mode === 'confirmed') {
      return `${base} bg-gradient-to-br from-blue-400 to-blue-600 text-white hover:from-blue-500 hover:to-blue-700 active:scale-95`;
    }
    
    if (isPressing) {
      return `${base} bg-gradient-to-br from-purple-500 to-purple-700 text-white active:scale-95`;
    }
    
    return `${base} bg-gradient-to-br from-purple-400 to-purple-600 text-white hover:from-purple-500 hover:to-purple-700 active:scale-95`;
  };

  const displayProgress = isPressing ? longPressProgress : (showProgress ? progress : 0);

  return (
    <button
      className={getButtonClasses()}
      onMouseDown={handleStart}
      onMouseUp={handleEnd}
      onMouseLeave={handleLeave}
      onTouchStart={handleStart}
      onTouchEnd={handleEnd}
      disabled={disabled || mode === 'timer'}
      style={{
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Progress ring for long press */}
        {displayProgress > 0 && (
          <svg
            className="absolute inset-0 w-full h-full transform -rotate-90"
            viewBox="0 0 100 100"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="rgba(255, 255, 255, 0.3)"
              strokeWidth="4"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="white"
              strokeWidth="4"
              strokeDasharray={`${2 * Math.PI * 45}`}
              strokeDashoffset={`${2 * Math.PI * 45 * (1 - displayProgress)}`}
              strokeLinecap="round"
              className="transition-all duration-75"
            />
          </svg>
        )}
        
        <span className="relative z-10 text-center px-2">
          {label}
        </span>
      </div>
    </button>
  );
};

