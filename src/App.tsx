import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useWaterStore } from './store/waterStore'
import type { SafetyStatus } from './store/waterStore'
import { ConnectionStatus } from './components/ConnectionStatus'
import { WaterMap } from './components/WaterMap'
import { Dashboard } from './components/Dashboard'
import { ReportWizard } from './components/ReportWizard'
import { Droplet, Info, Plus, ShieldCheck, X, Moon, Sun } from 'lucide-react'
import { playSynthSound } from './lib/audio'

const queryClient = new QueryClient()

function AppContent() {
  const { waterSources } = useWaterStore()
  
  // Map positioning state
  const [mapCenter, setMapCenter] = useState<[number, number]>([6.8, 80.25])
  const [mapZoom, setMapZoom] = useState<number>(9)
  
  // UI views state
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [selectedFilter, setSelectedFilter] = useState<SafetyStatus | 'All'>('All')
  
  // Custom Toast notification states
  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'warning' | 'info';
  } | null>(null)

  // Dark mode toggle state
  const [isDarkMode, setIsDarkMode] = useState(false)
  
  // Focused source tracking
  const [focusedSourceId, setFocusedSourceId] = useState<string | null>(null)

  // Trigger Toast Notification
  const triggerNotification = (message: string, type: 'success' | 'warning' | 'info') => {
    setNotification({ show: true, message, type })
    playSynthSound(type)
    setTimeout(() => {
      setNotification((prev) => (prev ? { ...prev, show: false } : null))
    }, 4500)
  }

  // Focus and fly to a specific coordinate
  const handleFocusSource = (lat: number, lng: number, id: string) => {
    setMapCenter([lat, lng])
    setMapZoom(13)
    setFocusedSourceId(id)
    triggerNotification('Focusing map on selected water source.', 'info')
  }

  // Filter sources for the map
  const filteredSources = waterSources.filter((src) => {
    if (selectedFilter === 'All') return true
    return src.safetyStatus === selectedFilter
  })

  const handleWizardSuccess = (status: 'synced' | 'queued') => {
    if (status === 'synced') {
      triggerNotification('Water safety report submitted and synchronized successfully!', 'success')
    } else {
      triggerNotification('Offline mode detected. Report saved in local queue and will sync automatically when connection restores.', 'warning')
    }
  }

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-300">
        
        {/* Toast Notification Container */}
        {notification?.show && (
          <div className="fixed top-5 left-1/2 transform -translate-x-1/2 z-[9999] w-full max-w-sm px-4">
            <div className={`border rounded-2xl shadow-xl p-4 flex items-center justify-between gap-3 text-xs font-semibold backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-top-4 ${
              notification.type === 'success'
                ? 'bg-emerald-500/95 text-white border-emerald-600'
                : notification.type === 'warning'
                ? 'bg-amber-500/95 text-white border-amber-600'
                : 'bg-blue-600/95 text-white border-blue-700'
            }`}>
              <div className="flex items-center gap-2">
                {notification.type === 'success' ? (
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                ) : (
                  <Info className="w-5 h-5 shrink-0" />
                )}
                <p className="leading-snug">{notification.message}</p>
              </div>
              <button 
                onClick={() => setNotification((prev) => (prev ? { ...prev, show: false } : null))}
                className="text-white/80 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Header Bar */}
        <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-blue-600 dark:bg-blue-700 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/20">
                <Droplet className="w-5 h-5 text-white fill-current animate-pulse" />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-50 flex items-center gap-1.5 font-heading">
                  HydroFlow
                  <span className="text-[10px] bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-bold px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-900/40">
                    Rural Water Quality
                  </span>
                </h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Crowdsourced water monitoring & safety maps</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Dark mode toggler */}
              <button
                onClick={() => { playSynthSound('click'); setIsDarkMode(!isDarkMode); }}
                className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 transition-colors"
                title="Toggle Dark Mode"
              >
                {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
              </button>

              <button
                onClick={() => { playSynthSound('click'); setIsWizardOpen(true); }}
                className="hidden sm:inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md shadow-blue-500/25 transition-all active:scale-98"
              >
                <Plus className="w-4 h-4" />
                Submit Report
              </button>
            </div>
          </div>
        </header>

        {/* Main Work Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          
          {/* Connection and Sync indicators */}
          <ConnectionStatus />

          {/* Map and details block */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Contamination Map Panel */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col h-[500px]">
              <div className="flex justify-between items-center mb-3 px-1">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Interactive Safety Map</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Currently showing {filteredSources.length} of {waterSources.length} monitored water resources
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-lg">
                  <div className="h-2 w-2 rounded-full bg-emerald-500"></div> Safe
                  <div className="h-2 w-2 rounded-full bg-amber-500 ml-1.5"></div> Awaiting
                  <div className="h-2 w-2 rounded-full bg-red-600 ml-1.5"></div> Contaminated
                </div>
              </div>
              <div className="flex-1 min-h-0">
                <WaterMap 
                  sources={filteredSources} 
                  mapCenter={mapCenter} 
                  mapZoom={mapZoom} 
                  focusedSourceId={focusedSourceId}
                />
              </div>
            </div>

            {/* Quick Helper Guide Widget */}
            <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Localized Crowdsourcing Info</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  In rural and semi-urban communities, official laboratory testing is done only once a year or after severe flooding. 
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
                  This system lets volunteers and field workers log observations from field kits. Our dynamic safety rating calculates contamination immediately based on critical parameters:
                </p>

                <ul className="mt-4 space-y-2.5 text-xs">
                  <li className="flex items-start gap-2">
                    <span className="shrink-0 h-4 w-4 bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-[10px] font-bold rounded-full flex items-center justify-center">pH</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      pH values below 6.5 or above 8.5 cause mineral leaching and pipeline corrosion.
                    </p>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="shrink-0 h-4 w-4 bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-[10px] font-bold rounded-full flex items-center justify-center">Fe</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Iron levels exceeding 0.3 PPM indicate metal intrusion, turning water rusty and foul-smelling.
                    </p>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="shrink-0 h-4 w-4 bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-[10px] font-bold rounded-full flex items-center justify-center">F</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Fluoride levels above 1.5 PPM trigger severe skeletal and dental fluorosis risk.
                    </p>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => { playSynthSound('click'); setIsWizardOpen(true); }}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-md transition-all active:scale-98"
                >
                  <Plus className="w-4 h-4" />
                  Launch Report Wizard
                </button>
                <p className="text-[10px] text-center text-slate-400 mt-2">
                  Works offline. Data will sync automatically when reconnected.
                </p>
              </div>
            </div>

          </div>

          {/* Stats, Filter, Alerts & Feed dashboard */}
          <Dashboard 
            onFocusSource={handleFocusSource} 
            selectedFilter={selectedFilter} 
            setSelectedFilter={setSelectedFilter}
            onOpenWizard={() => setIsWizardOpen(true)}
          />

        </main>

        {/* Footer */}
        <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-6 mt-12 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="text-xs text-slate-400">
              HydroFlow Rural Water Tracker &copy; 2026. Designed for localized safety reporting in areas with spotty network.
            </p>
          </div>
        </footer>

        {/* Wizard Dialog Overlay */}
        {isWizardOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="relative w-full max-w-lg animate-in zoom-in-95 duration-200">
              <ReportWizard 
                onClose={() => setIsWizardOpen(false)} 
                onSuccess={handleWizardSuccess} 
              />
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  )
}
