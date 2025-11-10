import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { OneButton } from './OneButton';

export const Level2: React.FC = () => {
  const {
    level2,
    ui,
    selectSleepTime,
    confirmSleepTime,
    changeSleepTime,
    selectWakeTime,
    confirmWakeTime,
    changeWakeTime,
    checkWakeWarning,
    confirmAwake,
    resetToLevel1,
  } = useAppStore();

  const [warningTimeRemaining, setWarningTimeRemaining] = useState(30);

  // Check for wake warning every second when schedule is active
  useEffect(() => {
    if (level2.wakeTimeConfirmed && !level2.wakeWarningActive) {
      const interval = setInterval(() => {
        checkWakeWarning();
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [level2.wakeTimeConfirmed, level2.wakeWarningActive, checkWakeWarning]);

  // Update warning countdown when warning is active
  useEffect(() => {
    if (level2.wakeWarningActive && level2.wakeWarningStartTime) {
      const interval = setInterval(() => {
        const elapsed = Date.now() - level2.wakeWarningStartTime!;
        const remaining = Math.max(0, 30 - Math.floor(elapsed / 1000));
        setWarningTimeRemaining(remaining);
        
        if (remaining === 0) {
          checkWakeWarning(); // Check if warning expired
        }
      }, 100);
      return () => clearInterval(interval);
    } else {
      setWarningTimeRemaining(30);
    }
  }, [level2.wakeWarningActive, level2.wakeWarningStartTime, checkWakeWarning]);

  const formatTime = (minutes: number): { hours: string; minutes: string; full: string } => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return {
      hours: hours.toString().padStart(2, '0'),
      minutes: mins.toString().padStart(2, '0'),
      full: `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`,
    };
  };

  const getButtonLabel = (): string => {
    if (ui.buttonMode === 'WAKE_WARNING_ACTIVE') {
      return `Hold ${warningTimeRemaining}s`;
    }
    if (ui.buttonMode === 'WAKE_CONFIRMING') {
      return 'Hold to confirm...';
    }
    if (ui.buttonMode === 'SLEEP_TIME_CONFIRMED' || ui.buttonMode === 'WAKE_TIME_CONFIRMED') {
      return 'Change Time';
    }
    if (ui.buttonMode === 'SLEEP_TIME_CONFIRMING' || ui.buttonMode === 'WAKE_TIME_CONFIRMING') {
      return 'Hold to confirm...';
    }
    return 'Tap to scroll';
  };

  const handleButtonTap = () => {
    if (ui.buttonMode === 'SLEEP_TIME_SELECT') {
      selectSleepTime();
    } else if (ui.buttonMode === 'WAKE_TIME_SELECT') {
      selectWakeTime();
    } else if (ui.buttonMode === 'SLEEP_TIME_CONFIRMED') {
      changeSleepTime();
    } else if (ui.buttonMode === 'WAKE_TIME_CONFIRMED') {
      changeWakeTime();
    }
  };

  const handleLongPress = () => {
    if (ui.buttonMode === 'SLEEP_TIME_SELECT' || ui.buttonMode === 'SLEEP_TIME_CONFIRMING') {
      confirmSleepTime();
    } else if (ui.buttonMode === 'WAKE_TIME_SELECT' || ui.buttonMode === 'WAKE_TIME_CONFIRMING') {
      confirmWakeTime();
    } else if (ui.buttonMode === 'WAKE_WARNING_ACTIVE') {
      confirmAwake();
    }
  };

  // Determine which time to display
  const isSelectingSleep = !level2.sleepTimeConfirmed || 
    ui.buttonMode === 'SLEEP_TIME_SELECT' || 
    ui.buttonMode === 'SLEEP_TIME_CONFIRMING' ||
    ui.buttonMode === 'SLEEP_TIME_CONFIRMED';
  
  const isSelectingWake = level2.sleepTimeConfirmed && 
    (!level2.wakeTimeConfirmed || 
     ui.buttonMode === 'WAKE_TIME_SELECT' || 
     ui.buttonMode === 'WAKE_TIME_CONFIRMING');

  const displayTime = isSelectingSleep 
    ? (level2.selectedSleepTimeMinutes || 23 * 60)
    : (level2.selectedWakeTimeMinutes || 7 * 60);
  
  const timeDisplay = formatTime(displayTime);

  // Show wake warning overlay
  if (level2.wakeWarningActive) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex flex-col items-center justify-center px-4 pb-32">
        <div className="max-w-md w-full text-center space-y-6">
          {/* Warning Icon */}
          <div className="text-8xl mb-4 animate-pulse">⚠️</div>
          
          {/* Title */}
          <h1 className="text-4xl font-bold text-red-800">
            Wake Up Confirmation
          </h1>
          
          {/* Time Remaining */}
          <div className="bg-red-500 rounded-full w-32 h-32 mx-auto flex items-center justify-center">
            <div className="text-5xl font-bold text-white">
              {warningTimeRemaining}
            </div>
          </div>
          
          {/* Instructions */}
          <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
            <p className="text-gray-800 text-lg font-semibold">
              Confirm you are awake!
            </p>
            <p className="text-gray-600">
              Hold the button for 5 seconds to confirm.
            </p>
            <p className="text-red-600 text-sm">
              ⏱️ {warningTimeRemaining} seconds remaining
            </p>
          </div>
        </div>
        
        {/* Bottom Button */}
        <OneButton
          label={getButtonLabel()}
          onTap={handleButtonTap}
          onLongPress={handleLongPress}
          mode="confirming"
          longPressDuration={5000}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex flex-col items-center justify-center px-4 pb-32">
      <div className="max-w-md w-full text-center space-y-6">
        {/* Icon */}
        <div className="text-6xl mb-4">🌙</div>
        
        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-800">
          Level 2 – Sleep Schedule
        </h1>
        
        {/* Day Progress */}
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="text-lg font-semibold text-gray-800">
            Day {level2.currentDay} / 14
          </div>
          <div className="text-sm text-gray-500 mt-1">
            Completed: {level2.completedDays.length} / 14 days
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 mt-2">
            <div 
              className="bg-gradient-to-r from-indigo-500 to-purple-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${(level2.completedDays.length / 14) * 100}%` }}
            />
          </div>
        </div>
        
        {/* Subtitle */}
        <p className="text-gray-600">
          {!level2.sleepTimeConfirmed 
            ? 'Pick the time you commit to go to sleep every day.'
            : !level2.wakeTimeConfirmed
            ? 'Pick the time you commit to wake up every day.'
            : 'Sleep schedule is active. Waiting for wake confirmation...'}
        </p>
        
        {/* Time Display - iOS Alarm Style */}
        <div className="bg-gradient-to-br from-indigo-400 to-purple-600 rounded-2xl shadow-lg p-8 sm:p-12">
          <div className="flex items-baseline justify-center gap-2 mb-2">
            {/* Hours */}
            <div className="text-8xl sm:text-9xl font-light text-white tracking-tight">
              {timeDisplay.hours}
            </div>
            {/* Colon */}
            <div className="text-8xl sm:text-9xl font-light text-white/90 pb-2">
              :
            </div>
            {/* Minutes */}
            <div className="text-8xl sm:text-9xl font-light text-white tracking-tight">
              {timeDisplay.minutes}
            </div>
          </div>
          {/* Label */}
          <div className="text-indigo-100 text-sm font-medium mt-2">
            {isSelectingSleep ? 'Sleep Time' : 'Wake Time'}
          </div>
        </div>
        
        {/* Instructions */}
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
          {level2.sleepTimeConfirmed && level2.wakeTimeConfirmed ? (
            <>
              <p className="text-gray-700">
                Schedule active! You'll get a wake confirmation prompt 10 minutes after your wake time.
              </p>
              <p className="text-gray-600 text-sm">
                Sleep: {formatTime(level2.selectedSleepTimeMinutes || 23 * 60).full} | 
                Wake: {formatTime(level2.selectedWakeTimeMinutes || 7 * 60).full}
              </p>
            </>
          ) : (isSelectingSleep && level2.sleepTimeConfirmed) || (!isSelectingSleep && !level2.wakeTimeConfirmed) ? (
            <>
              <p className="text-gray-700">
                Tap button to scroll in 10-minute steps.
              </p>
              <p className="text-gray-600 text-sm">
                Long-press 3 seconds to confirm.
              </p>
            </>
          ) : (
            <>
              <p className="text-gray-700">
                Tap button to scroll in 10-minute steps.
              </p>
              <p className="text-gray-600 text-sm">
                Long-press 3 seconds to confirm.
              </p>
            </>
          )}
        </div>
        
        {/* Message */}
        {ui.message && (
          <div className={`rounded-2xl p-4 ${
            ui.message.includes('✅') || ui.message.includes('🎉')
              ? 'bg-green-100 border border-green-400 text-green-800'
              : ui.message.includes('⚠️')
              ? 'bg-yellow-100 border border-yellow-400 text-yellow-800'
              : 'bg-blue-100 border border-blue-400 text-blue-800'
          }`}>
            {ui.message}
          </div>
        )}

        {/* Debug Reset Button */}
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl p-4">
          <button
            onClick={resetToLevel1}
            className="w-full bg-orange-400 hover:bg-orange-500 text-white text-xs py-2 px-4 rounded font-bold"
          >
            🔄 Reset to Level 1
          </button>
        </div>
      </div>
      
      {/* Bottom Button */}
      <OneButton
        label={getButtonLabel()}
        onTap={handleButtonTap}
        onLongPress={handleLongPress}
        mode={
          ui.buttonMode === 'WAKE_WARNING_ACTIVE' || ui.buttonMode === 'WAKE_CONFIRMING' ? 'confirming' :
          ui.buttonMode === 'SLEEP_TIME_CONFIRMED' || ui.buttonMode === 'WAKE_TIME_CONFIRMED' ? 'confirmed' :
          ui.buttonMode === 'SLEEP_TIME_CONFIRMING' || ui.buttonMode === 'WAKE_TIME_CONFIRMING' ? 'confirming' :
          'select'
        }
        longPressDuration={
          ui.buttonMode === 'WAKE_WARNING_ACTIVE' ? 5000 : 3000
        }
      />
    </div>
  );
};
