import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Target seconds for each day (5, 10, 15, 20, 25, 30, 45 minutes)
const TARGET_SECONDS_BY_DAY: Record<number, number> = {
  1: 5 * 60,   // 5 minutes
  2: 10 * 60,  // 10 minutes
  3: 15 * 60,  // 15 minutes
  4: 20 * 60,  // 20 minutes
  5: 25 * 60,  // 25 minutes
  6: 30 * 60,  // 30 minutes
  7: 45 * 60,  // 45 minutes
};

export type ButtonMode = 
  | 'IDLE' 
  | 'TIMER_RUNNING' 
  | 'TIMER_COMPLETE' 
  | 'SLEEP_TIME_SELECT' 
  | 'SLEEP_TIME_CONFIRMING' 
  | 'SLEEP_TIME_CONFIRMED'
  | 'WAKE_TIME_SELECT'
  | 'WAKE_TIME_CONFIRMING'
  | 'WAKE_TIME_CONFIRMED'
  | 'WAKE_WARNING_ACTIVE'
  | 'WAKE_CONFIRMING';

interface Level1State {
  currentDay: number;
  completedDays: number[];
  isRunning: boolean;
  activeTimerSeconds: number;
  targetSecondsForDay: number;
  lastStartTime: number | null;
}

interface Level2State {
  currentDay: number;
  completedDays: number[];
  selectedSleepTimeMinutes: number | null;
  selectedWakeTimeMinutes: number | null;
  sleepTimeConfirmed: boolean;
  wakeTimeConfirmed: boolean;
  wakeWarningActive: boolean;
  wakeWarningStartTime: number | null;
  lastWakeCheckTime: number | null;
}

interface UIState {
  buttonMode: ButtonMode;
  message: string;
}

interface AppState {
  currentLevel: 1 | 2;
  level1: Level1State;
  level2: Level2State;
  ui: UIState;
  debug: {
    timeSpeedMultiplier: number; // 1 = normal, 10 = 10x faster, etc.
  };
  
  // Actions
  startTimer: () => void;
  updateTimer: () => void;
  completeTimer: () => void;
  acknowledgeCompletion: () => void;
  selectSleepTime: () => void;
  confirmSleepTime: () => void;
  changeSleepTime: () => void;
  selectWakeTime: () => void;
  confirmWakeTime: () => void;
  changeWakeTime: () => void;
  checkWakeWarning: () => void;
  confirmAwake: () => void;
  completeDay2: () => void;
  setMessage: (message: string) => void;
  initialize: () => void;
  // Debug actions
  setTimeSpeed: (multiplier: number) => void;
  instantCompleteTimer: () => void;
  resetToLevel1: () => void;
}

const getTargetSecondsForDay = (day: number): number => {
  return TARGET_SECONDS_BY_DAY[day] || TARGET_SECONDS_BY_DAY[7];
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get): AppState => ({
      currentLevel: 1,
      level1: {
        currentDay: 1,
        completedDays: [],
        isRunning: false,
        activeTimerSeconds: 0,
        targetSecondsForDay: getTargetSecondsForDay(1),
        lastStartTime: null,
      },
      level2: {
        currentDay: 1,
        completedDays: [],
        selectedSleepTimeMinutes: 23 * 60, // Default 23:00
        selectedWakeTimeMinutes: 7 * 60, // Default 07:00
        sleepTimeConfirmed: false,
        wakeTimeConfirmed: false,
        wakeWarningActive: false,
        wakeWarningStartTime: null,
        lastWakeCheckTime: null,
      },
      ui: {
        buttonMode: 'IDLE',
        message: '',
      },
      debug: {
        timeSpeedMultiplier: 1, // Normal speed by default
      },

      initialize: () => {
        const state = get();
        
        // Recalculate timer if it was running
        if (state.level1.isRunning && state.level1.lastStartTime) {
          const now = Date.now();
          const elapsed = Math.floor((now - state.level1.lastStartTime) / 1000);
          const speedMultiplier = state.debug.timeSpeedMultiplier;
          const adjustedElapsed = Math.floor(elapsed * speedMultiplier);
          const remaining = Math.max(0, state.level1.targetSecondsForDay - adjustedElapsed);
          
          if (remaining <= 0) {
            // Timer completed while app was closed
            get().completeTimer();
          } else {
            set({
              level1: {
                ...state.level1,
                activeTimerSeconds: remaining,
              },
            });
          }
        }
        
        // Check wake warning for Level 2
        if (state.currentLevel === 2 && state.level2.wakeTimeConfirmed) {
          get().checkWakeWarning();
        }
      },

      startTimer: () => {
        const state = get();
        if (state.currentLevel !== 1 || state.level1.isRunning) return;
        
        const targetSeconds = getTargetSecondsForDay(state.level1.currentDay);
        const now = Date.now();
        
        set({
          level1: {
            ...state.level1,
            isRunning: true,
            activeTimerSeconds: targetSeconds,
            targetSecondsForDay: targetSeconds,
            lastStartTime: now,
          },
          ui: {
            ...state.ui,
            buttonMode: 'TIMER_RUNNING',
            message: "Don't touch your phone until the timer ends.",
          },
        });
      },

      updateTimer: () => {
        const state = get();
        if (!state.level1.isRunning || !state.level1.lastStartTime) return;
        
        const now = Date.now();
        const elapsed = Math.floor((now - state.level1.lastStartTime) / 1000);
        const speedMultiplier = state.debug.timeSpeedMultiplier;
        const adjustedElapsed = Math.floor(elapsed * speedMultiplier);
        const remaining = Math.max(0, state.level1.targetSecondsForDay - adjustedElapsed);
        
        if (remaining <= 0) {
          get().completeTimer();
        } else {
          set({
            level1: {
              ...state.level1,
              activeTimerSeconds: remaining,
            },
          });
        }
      },

      completeTimer: () => {
        const state = get();
        const currentDay = state.level1.currentDay;
        const completedDays = [...state.level1.completedDays];
        
        if (!completedDays.includes(currentDay)) {
          completedDays.push(currentDay);
        }
        
        let newLevel: 1 | 2 = state.currentLevel;
        let newDay = currentDay;
        
        if (currentDay < 7) {
          newDay = currentDay + 1;
        } else {
          // Completed all 7 days, unlock Level 2
          newLevel = 2;
        }
        
        set({
          currentLevel: newLevel,
          level1: {
            ...state.level1,
            isRunning: false,
            activeTimerSeconds: 0,
            currentDay: newDay,
            completedDays,
            lastStartTime: null,
            targetSecondsForDay: getTargetSecondsForDay(newDay),
          },
          ui: {
            ...state.ui,
            buttonMode: 'TIMER_COMPLETE',
            message: currentDay === 7 
              ? "Congratulations! You completed Level 1! Level 2 unlocked."
              : `Nice! You completed Day ${currentDay}.`,
          },
        });
      },

      acknowledgeCompletion: () => {
        const state = get();
        if (state.currentLevel === 2) {
          // If both times are confirmed, start tracking
          if (state.level2.sleepTimeConfirmed && state.level2.wakeTimeConfirmed) {
            set({
              ui: {
                ...state.ui,
                buttonMode: 'WAKE_TIME_CONFIRMED',
                message: 'Sleep schedule active. Waiting for wake time...',
              },
            });
            // Start checking for wake warning
            get().checkWakeWarning();
          } else if (!state.level2.sleepTimeConfirmed) {
            set({
              ui: {
                ...state.ui,
                buttonMode: 'SLEEP_TIME_SELECT',
                message: '',
              },
            });
          } else {
            set({
              ui: {
                ...state.ui,
                buttonMode: 'WAKE_TIME_SELECT',
                message: '',
              },
            });
          }
        } else {
          set({
            ui: {
              ...state.ui,
              buttonMode: 'IDLE',
              message: '',
            },
          });
        }
      },

      selectSleepTime: () => {
        const state = get();
        if (state.currentLevel !== 2) return;
        
        const currentMinutes = state.level2.selectedSleepTimeMinutes || 23 * 60;
        const newMinutes = (currentMinutes + 10) % (24 * 60); // Wrap at 24 hours
        
        set({
          level2: {
            ...state.level2,
            selectedSleepTimeMinutes: newMinutes,
            sleepTimeConfirmed: false,
          },
          ui: {
            ...state.ui,
            buttonMode: 'SLEEP_TIME_SELECT',
          },
        });
      },

      confirmSleepTime: () => {
        const state = get();
        const minutes = state.level2.selectedSleepTimeMinutes || 23 * 60;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
        
        set({
          level2: {
            ...state.level2,
            sleepTimeConfirmed: true,
          },
          ui: {
            ...state.ui,
            buttonMode: 'SLEEP_TIME_CONFIRMED',
            message: `Sleep time set to ${timeStr}. Now set your wake time.`,
          },
        });
      },

      changeSleepTime: () => {
        const state = get();
        set({
          level2: {
            ...state.level2,
            sleepTimeConfirmed: false,
          },
          ui: {
            ...state.ui,
            buttonMode: 'SLEEP_TIME_SELECT',
            message: '',
          },
        });
      },

      selectWakeTime: () => {
        const state = get();
        if (state.currentLevel !== 2) return;
        
        const currentMinutes = state.level2.selectedWakeTimeMinutes || 7 * 60;
        const newMinutes = (currentMinutes + 10) % (24 * 60); // Wrap at 24 hours
        
        set({
          level2: {
            ...state.level2,
            selectedWakeTimeMinutes: newMinutes,
            wakeTimeConfirmed: false,
          },
          ui: {
            ...state.ui,
            buttonMode: 'WAKE_TIME_SELECT',
          },
        });
      },

      confirmWakeTime: () => {
        const state = get();
        const minutes = state.level2.selectedWakeTimeMinutes || 7 * 60;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
        
        set({
          level2: {
            ...state.level2,
            wakeTimeConfirmed: true,
          },
          ui: {
            ...state.ui,
            buttonMode: 'WAKE_TIME_CONFIRMED',
            message: `Wake time set to ${timeStr}. Schedule active!`,
          },
        });
        
        // Start checking for wake warning
        get().checkWakeWarning();
      },

      changeWakeTime: () => {
        const state = get();
        set({
          level2: {
            ...state.level2,
            wakeTimeConfirmed: false,
          },
          ui: {
            ...state.ui,
            buttonMode: 'WAKE_TIME_SELECT',
            message: '',
          },
        });
      },

      checkWakeWarning: () => {
        const state = get();
        if (state.currentLevel !== 2 || !state.level2.wakeTimeConfirmed) return;
        
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const wakeMinutes = state.level2.selectedWakeTimeMinutes || 7 * 60;
        
        // Calculate time 10 minutes after wake time
        const warningTime = (wakeMinutes + 10) % (24 * 60);
        
        // Check if we're in the warning window (10-10:30 minutes after wake time)
        let shouldShowWarning = false;
        if (warningTime <= currentMinutes && currentMinutes < warningTime + 30) {
          shouldShowWarning = true;
        } else if (warningTime > 1440 - 30) {
          // Handle wrap-around (e.g., wake at 23:50, warning at 00:00-00:20)
          const wrapWarningEnd = (warningTime + 30) % 1440;
          if (currentMinutes < wrapWarningEnd) {
            shouldShowWarning = true;
          }
        }
        
        if (shouldShowWarning && !state.level2.wakeWarningActive) {
          // Start warning
          set({
            level2: {
              ...state.level2,
              wakeWarningActive: true,
              wakeWarningStartTime: Date.now(),
            },
            ui: {
              ...state.ui,
              buttonMode: 'WAKE_WARNING_ACTIVE',
              message: '⚠️ Confirm you are awake! Hold button for 5 seconds.',
            },
          });
        } else if (state.level2.wakeWarningActive && state.level2.wakeWarningStartTime) {
          // Check if warning expired (30 seconds)
          const warningElapsed = Date.now() - state.level2.wakeWarningStartTime;
          if (warningElapsed > 30000) {
            // Warning expired, mark day as incomplete
            set({
              level2: {
                ...state.level2,
                wakeWarningActive: false,
                wakeWarningStartTime: null,
              },
              ui: {
                ...state.ui,
                buttonMode: 'WAKE_TIME_CONFIRMED',
                message: '⚠️ You missed the wake confirmation window. Day not completed.',
              },
            });
          } else if (!shouldShowWarning) {
            // Warning window passed
            set({
              level2: {
                ...state.level2,
                wakeWarningActive: false,
                wakeWarningStartTime: null,
              },
              ui: {
                ...state.ui,
                buttonMode: 'WAKE_TIME_CONFIRMED',
                message: '⚠️ You missed the wake confirmation window. Day not completed.',
              },
            });
          }
        }
        
        set({
          level2: {
            ...state.level2,
            lastWakeCheckTime: Date.now(),
          },
        });
      },

      confirmAwake: () => {
        const state = get();
        if (!state.level2.wakeWarningActive) return;
        
        // Mark day as completed
        const currentDay = state.level2.currentDay;
        const completedDays = [...state.level2.completedDays];
        
        if (!completedDays.includes(currentDay)) {
          completedDays.push(currentDay);
        }
        
        let newDay = currentDay;
        if (currentDay < 14) {
          newDay = currentDay + 1;
        }
        
        set({
          level2: {
            ...state.level2,
            currentDay: newDay,
            completedDays,
            wakeWarningActive: false,
            wakeWarningStartTime: null,
          },
          ui: {
            ...state.ui,
            buttonMode: 'WAKE_TIME_CONFIRMED',
            message: currentDay === 14
              ? '🎉 Congratulations! You completed all 14 days!'
              : `✅ Day ${currentDay} completed! ${14 - newDay} days remaining.`,
          },
        });
      },

      completeDay2: () => {
        // Helper function if needed
        get().confirmAwake();
      },

      setMessage: (message: string) => {
        set((state: AppState) => ({
          ui: {
            ...state.ui,
            message,
          },
        }));
      },

      // Debug actions
      setTimeSpeed: (multiplier: number) => {
        set((state: AppState) => ({
          debug: {
            ...state.debug,
            timeSpeedMultiplier: Math.max(1, multiplier),
          },
        }));
      },

      instantCompleteTimer: () => {
        const state = get();
        if (state.level1.isRunning) {
          get().completeTimer();
        }
      },

      resetToLevel1: () => {
        set({
          currentLevel: 1,
          level1: {
            currentDay: 1,
            completedDays: [],
            isRunning: false,
            activeTimerSeconds: 0,
            targetSecondsForDay: getTargetSecondsForDay(1),
            lastStartTime: null,
          },
          level2: {
            currentDay: 1,
            completedDays: [],
            selectedSleepTimeMinutes: 23 * 60,
            selectedWakeTimeMinutes: 7 * 60,
            sleepTimeConfirmed: false,
            wakeTimeConfirmed: false,
            wakeWarningActive: false,
            wakeWarningStartTime: null,
            lastWakeCheckTime: null,
          },
          ui: {
            buttonMode: 'IDLE',
            message: 'Reset to Level 1. Ready to start!',
          },
          debug: {
            timeSpeedMultiplier: 1,
          },
        });
      },
    }),
    {
      name: 'levelup-storage',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          console.error('Error rehydrating store:', error);
          // Clear corrupted data
          try {
            localStorage.removeItem('levelup-storage');
          } catch (e) {
            console.error('Error clearing localStorage:', e);
          }
        }
      },
    }
  )
);

