import React from 'react'
import { useWaterStore } from '../store/waterStore'
import { playSynthSound } from '../lib/audio'
import type { SafetyStatus } from '../store/waterStore'
import { Droplet, AlertTriangle, ShieldAlert, CheckCircle, Clock, Map, Navigation, ShieldCheck } from 'lucide-react'

interface DashboardProps {
  onFocusSource: (lat: number, lng: number, id: string) => void;
  selectedFilter: SafetyStatus | 'All';
  setSelectedFilter: (filter: SafetyStatus | 'All') => void;
  onOpenWizard: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  onFocusSource, 
  selectedFilter, 
  setSelectedFilter,
  onOpenWizard
}) => {
  const { waterSources, offlineQueue, resolveSource } = useWaterStore()

  // Calculate statistics
  const totalSources = waterSources.length
  const safeCount = waterSources.filter((s) => s.safetyStatus === 'Safe').length
  const contaminatedCount = waterSources.filter((s) => s.safetyStatus === 'Contaminated').length
  const pendingTestCount = waterSources.filter((s) => s.safetyStatus === 'Awaiting Test').length
  const pendingSyncCount = offlineQueue.length

  const safePercentage = totalSources > 0 ? Math.round((safeCount / totalSources) * 100) : 100

  // Filter contaminated sources for Public Alerts
  const contaminatedAlerts = waterSources.filter((s) => s.safetyStatus === 'Contaminated')

  return (
    <div className="space-y-6">
      {/* Overview Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Stat 1: Total */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Sources</span>
            <div className="p-1.5 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-lg">
              <Droplet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalSources}</span>
            <span className="text-xs text-slate-400">active points</span>
          </div>
        </div>

        {/* Stat 2: Safe % */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Water Safety Score</span>
            <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{safePercentage}%</span>
            <span className="text-xs text-slate-400">safe sources</span>
          </div>
        </div>

        {/* Stat 3: Contaminated */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Contaminated</span>
            <div className="p-1.5 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{contaminatedCount}</span>
            <span className="text-xs text-red-500 font-medium">high-risk alerts</span>
          </div>
        </div>

        {/* Stat 4: Pending Sync & Tests */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Awaiting Tests</span>
            <div className="p-1.5 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{pendingTestCount}</span>
            {pendingSyncCount > 0 ? (
              <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded font-bold">
                +{pendingSyncCount} offline
              </span>
            ) : (
              <span className="text-xs text-slate-400">verification pending</span>
            )}
          </div>
        </div>
      </div>

      {/* Map Filter Controls and Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div>
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">Map Filter controls</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">Filter geographic markers on the contamination map</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {(['All', 'Safe', 'Contaminated', 'Awaiting Test'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => { playSynthSound('click'); setSelectedFilter(filter); }}
              className={`flex-1 sm:flex-initial text-xs font-bold px-3 py-2 rounded-xl border transition-all ${
                selectedFilter === filter
                  ? 'bg-blue-600 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-950'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Layout: Left column is Public Safety Alerts, Right column is Source List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Public Safety Alerts (Span 1) */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col h-[400px]">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Public Safety Alerts</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Newly reported high-risk sources</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {contaminatedAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <ShieldCheck className="w-10 h-10 text-emerald-500 opacity-80 mb-2" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">All Sources Monitored Safe</p>
                <p className="text-[10px] text-slate-400 mt-1">No active high-risk contamination reports currently in this region.</p>
              </div>
            ) : (
              contaminatedAlerts.map((source) => (
                <div 
                  key={source.id} 
                  className="bg-red-50/40 dark:bg-red-950/10 border border-red-100 dark:border-red-900/30 rounded-xl p-3.5 hover:border-red-300 dark:hover:border-red-800 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{source.name}</h4>
                      <span className="shrink-0 text-[9px] bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                        Contaminated
                      </span>
                    </div>
                    
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                      {source.physical.description || 'No descriptive details available. Visual contamination confirmed.'}
                    </p>
                    
                    <div className="grid grid-cols-3 gap-1 mt-3 border-t border-red-100/50 dark:border-red-900/20 pt-2 text-[10px] text-slate-600 dark:text-slate-400 font-semibold">
                      <p>pH: <span className="text-red-600 dark:text-red-400">{source.chemical.ph}</span></p>
                      <p>Iron: <span className="text-red-600 dark:text-red-400">{source.chemical.iron}</span></p>
                      <p>Fluoride: <span className="text-red-600 dark:text-red-400">{source.chemical.fluoride}</span></p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-2 border-t border-slate-100 dark:border-slate-800/50">
                    <button 
                      onClick={() => { playSynthSound('info'); onFocusSource(source.latitude, source.longitude, source.id); }}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Navigation className="w-3 h-3" />
                      Locate Map
                    </button>
                    <button 
                      onClick={() => { playSynthSound('success'); resolveSource(source.id, 'Safe'); }}
                      className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-1 rounded transition-colors"
                    >
                      Remediated
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Localized Sources Feed (Span 2) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col h-[400px]">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 font-heading">Localized Water Sources</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Submissions from field logs ({waterSources.length})</p>
            </div>
            <button 
              onClick={() => { playSynthSound('click'); onOpenWizard(); }}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition-colors duration-150 active:scale-95"
            >
              Add New Report
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {waterSources
              .filter(src => selectedFilter === 'All' || src.safetyStatus === selectedFilter)
              .map((source) => (
                <div 
                  key={source.id}
                  className="bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex justify-between items-center gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{source.name}</h4>
                      <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase border ${
                        source.safetyStatus === 'Safe'
                          ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                          : source.safetyStatus === 'Contaminated'
                          ? 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/50'
                          : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50'
                      }`}>
                        {source.safetyStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <p>Type: <span className="font-semibold">{source.type}</span></p>
                      <p>Tested: <span className="font-semibold">{new Date(source.lastTested).toLocaleDateString()}</span></p>
                      <p>Reporter: <span className="font-semibold truncate">{source.reporter}</span></p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { playSynthSound('info'); onFocusSource(source.latitude, source.longitude, source.id); }}
                      className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-350 transition-colors tooltip"
                      title="Show on map"
                    >
                      <Map className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

      </div>
    </div>
  )
}
