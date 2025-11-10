import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { OneButton } from './OneButton';

export const Level1: React.FC = () => {
  const {
    level1,
    ui,
    debug,
    startTimer,
    updateTimer,
    acknowledgeCompletion,
    setTimeSpeed,
    instantCompleteTimer,
    resetToLevel1,
  } = useAppStore();

  // Update timer every second when running
  useEffect(() => {
    if (level1.isRunning) {
      const interval = setInterval(() => {
        updateTimer();
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [level1.isRunning, updateTimer]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTargetTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    return `${mins} minute${mins !== 1 ? 's' : ''}`;
  };

  const getButtonLabel = (): string => {
    if (ui.buttonMode === 'TIMER_RUNNING') {
      return formatTime(level1.activeTimerSeconds);
    }
    if (ui.buttonMode === 'TIMER_COMPLETE') {
      return 'Continue';
    }
    return `Start ${formatTime(level1.targetSecondsForDay)}`;
  };

  const handleButtonTap = () => {
    if (ui.buttonMode === 'IDLE') {
      startTimer();
    } else if (ui.buttonMode === 'TIMER_COMPLETE') {
      acknowledgeCompletion();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col items-center justify-center px-4 pb-32">
      <div className="max-w-md w-full text-center space-y-6">
        {/* Icon */}
        <div className="text-6xl mb-4">📱</div>
        
        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-800">
          Level 1 – Leave Your Phone
        </h1>
        
        {/* Subtitle */}
        <p className="text-gray-600">
          Build focus by leaving your phone alone for increasing durations.
        </p>
        
        {/* Day Info */}
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
          <div className="text-2xl font-semibold text-gray-800">
            Day {level1.currentDay} – {formatTargetTime(level1.targetSecondsForDay)}
          </div>
          
          {/* Progress Display */}
          <div className="space-y-2">
            <div className="text-sm text-gray-500">
              Completed: {level1.completedDays.length} / 7 days
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${(level1.completedDays.length / 7) * 100}%` }}
              />
            </div>
          </div>
        </div>
        
        {/* Timer Display */}
        {level1.isRunning && (
          <div className="bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl shadow-lg p-8">
            <div className="text-6xl font-bold text-white mb-4">
              {formatTime(level1.activeTimerSeconds)}
            </div>
            <p className="text-purple-100 text-lg">
              Don't touch your phone until the timer ends.
            </p>
          </div>
        )}
        
        {/* Instructions */}
        {!level1.isRunning && ui.buttonMode === 'IDLE' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <p className="text-gray-700">
              Tap the button to start your no-phone timer for today.
            </p>
          </div>
        )}
        
        {/* Message */}
        {ui.message && (
          <div className="bg-green-100 border border-green-400 text-green-800 rounded-2xl p-4">
            {ui.message}
          </div>
        )}

        {/* Debug Panel */}
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl p-4 space-y-3">
          <div className="text-sm font-bold text-yellow-800 mb-2">🔧 Debug Controls</div>
          
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <label className="text-xs text-yellow-700 w-24">Speed:</label>
              <input
                type="range"
                min="1"
                max="60"
                value={debug.timeSpeedMultiplier}
                onChange={(e) => setTimeSpeed(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-xs text-yellow-700 w-12 text-right">
                {debug.timeSpeedMultiplier}x
              </span>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setTimeSpeed(1)}
                className="flex-1 bg-yellow-200 hover:bg-yellow-300 text-yellow-800 text-xs py-1 px-2 rounded"
              >
                1x
              </button>
              <button
                onClick={() => setTimeSpeed(10)}
                className="flex-1 bg-yellow-200 hover:bg-yellow-300 text-yellow-800 text-xs py-1 px-2 rounded"
              >
                10x
              </button>
              <button
                onClick={() => setTimeSpeed(60)}
                className="flex-1 bg-yellow-200 hover:bg-yellow-300 text-yellow-800 text-xs py-1 px-2 rounded"
              >
                60x
              </button>
            </div>
            
            {level1.isRunning && (
              <button
                onClick={instantCompleteTimer}
                className="w-full bg-red-400 hover:bg-red-500 text-white text-xs py-2 px-4 rounded font-bold"
              >
                ⚡ Instant Complete Timer
              </button>
            )}
            
            <button
              onClick={resetToLevel1}
              className="w-full bg-orange-400 hover:bg-orange-500 text-white text-xs py-2 px-4 rounded font-bold"
            >
              🔄 Reset to Level 1
            </button>
          </div>
        </div>
      </div>
      
      {/* Bottom Button */}
      <OneButton
        label={getButtonLabel()}
        onTap={handleButtonTap}
        mode={
          ui.buttonMode === 'TIMER_RUNNING' ? 'timer' :
          ui.buttonMode === 'TIMER_COMPLETE' ? 'complete' :
          'idle'
        }
        disabled={ui.buttonMode === 'TIMER_RUNNING'}
      />
    </div>
  );
};

