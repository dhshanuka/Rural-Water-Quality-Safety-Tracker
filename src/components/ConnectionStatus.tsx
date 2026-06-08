import React, { useEffect } from 'react'
import { useWaterStore } from '../store/waterStore'
import { Wifi, WifiOff, RefreshCw, AlertCircle } from 'lucide-react'
import confetti from 'canvas-confetti'
import { playSynthSound } from '../lib/audio'

export const ConnectionStatus: React.FC = () => {
  const { isOnline, setOnlineStatus, offlineQueue, syncQueue } = useWaterStore()

  // Listen for actual browser online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setOnlineStatus(true)
      triggerConfetti()
      playSynthSound('success')
    }
    const handleOffline = () => {
      setOnlineStatus(false)
      playSynthSound('warning')
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [setOnlineStatus])

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#10b981', '#3b82f6', '#059669']
    })
  }

  const handleManualSync = () => {
    if (offlineQueue.length > 0) {
      syncQueue()
      triggerConfetti()
      playSynthSound('success')
    }
  }

  return (
    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-lg transition-all duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Connection status header */}
        <div className="flex items-center gap-3">
          <div className={`relative flex h-3 w-3`}>
            {isOnline && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-3 w-3 ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              Network Status: {isOnline ? 'Online' : 'Offline Mode'}
              {isOnline ? (
                <Wifi className="w-4 h-4 text-emerald-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-500" />
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isOnline 
                ? 'Connected to server. Data will sync in real-time.' 
                : 'Reports will be queued locally and synced when online.'}
            </p>
          </div>
        </div>

        {/* Toggle simulator and status badges */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Simulated Offline Switch */}
          <label className="flex items-center cursor-pointer select-none text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="mr-2">Simulate Offline</span>
            <div className="relative">
              <input 
                type="checkbox" 
                checked={!isOnline} 
                onChange={(e) => {
                  const nextOnline = !e.target.checked
                  setOnlineStatus(nextOnline)
                  playSynthSound(nextOnline ? 'success' : 'warning')
                }} 
                className="sr-only"
              />
              <div className={`box-block w-10 h-6 rounded-full transition-colors duration-200 ${!isOnline ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-700'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform duration-200 ${!isOnline ? 'transform translate-x-4' : ''}`}></div>
            </div>
          </label>

          {/* Sync status section */}
          {offlineQueue.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 text-xs font-medium px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-900/50">
                <AlertCircle className="w-3.5 h-3.5" />
                {offlineQueue.length} Pending
              </span>
              
              {isOnline && (
                <button
                  onClick={handleManualSync}
                  className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-sm transition-colors duration-150 active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
                  Sync Now
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
