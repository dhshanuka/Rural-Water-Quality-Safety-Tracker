import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type WaterSourceType = 'Well' | 'Stream' | 'Tap' | 'Rainwater';
export type SafetyStatus = 'Safe' | 'Contaminated' | 'Awaiting Test';

export interface PhysicalObservations {
  color: 'Clear' | 'Turbid' | 'Brown/Yellow' | 'Other';
  odor: 'None' | 'Chemical' | 'Rotten Egg' | 'Musty/Earthy';
  visibleWaste: boolean;
  description: string;
}

export interface ChemicalPpm {
  ph: number; // 0-14
  iron: number; // PPM
  fluoride: number; // PPM
}

export interface WaterSource {
  id: string;
  name: string;
  type: WaterSourceType;
  latitude: number;
  longitude: number;
  safetyStatus: SafetyStatus;
  lastTested: string;
  physical: PhysicalObservations;
  chemical: ChemicalPpm;
  reporter: string;
  imageUrl?: string;
  isSynced?: boolean; // Flag to indicate if sync'd or was offline
}

export interface QueuedReport {
  id: string;
  name: string;
  type: WaterSourceType;
  latitude: number;
  longitude: number;
  safetyStatus: SafetyStatus;
  physical: PhysicalObservations;
  chemical: ChemicalPpm;
  reporter: string;
  imageUrl?: string;
  timestamp: string;
}

interface WaterState {
  waterSources: WaterSource[];
  offlineQueue: QueuedReport[];
  isOnline: boolean;
  // Actions
  setOnlineStatus: (status: boolean) => void;
  addReport: (report: Omit<QueuedReport, 'id' | 'timestamp'>) => { status: 'synced' | 'queued', report: WaterSource | QueuedReport };
  syncQueue: () => void;
  clearQueue: () => void;
  resolveSource: (id: string, newStatus: SafetyStatus) => void;
}

// Initial realistic mock data in a rural community context
const initialMockSources: WaterSource[] = [
  {
    id: 'src-1',
    name: 'Elpitiya Village Well #1',
    type: 'Well',
    latitude: 6.2578,
    longitude: 80.1795,
    safetyStatus: 'Safe',
    lastTested: '2026-06-05T08:30:00Z',
    physical: {
      color: 'Clear',
      odor: 'None',
      visibleWaste: false,
      description: 'Main well located near the community center. Constantly filtered.',
    },
    chemical: {
      ph: 7.2,
      iron: 0.1,
      fluoride: 0.4,
    },
    reporter: 'Field Officer Kamal',
    imageUrl: 'https://images.unsplash.com/photo-1542044896530-05d85be9b11a?w=400&q=80',
    isSynced: true,
  },
  {
    id: 'src-2',
    name: 'Thalgaswela Stream Intake',
    type: 'Stream',
    latitude: 6.2731,
    longitude: 80.1942,
    safetyStatus: 'Contaminated',
    lastTested: '2026-06-07T14:15:00Z',
    physical: {
      color: 'Brown/Yellow',
      odor: 'Musty/Earthy',
      visibleWaste: true,
      description: 'Runoff from nearby agricultural fields. High turbidity observed.',
    },
    chemical: {
      ph: 6.1,
      iron: 2.8, // Dangerous PPM
      fluoride: 0.9,
    },
    reporter: 'Suresh Kumara (Resident)',
    imageUrl: 'https://images.unsplash.com/photo-1508873696983-2df519f0397e?w=400&q=80',
    isSynced: true,
  },
  {
    id: 'src-3',
    name: 'Maho East Tap Station',
    type: 'Tap',
    latitude: 7.8211,
    longitude: 80.2709,
    safetyStatus: 'Awaiting Test',
    lastTested: '2026-06-01T10:00:00Z',
    physical: {
      color: 'Turbid',
      odor: 'Chemical',
      visibleWaste: false,
      description: 'Reported slight chlorine smell. Need chemical panel verification.',
    },
    chemical: {
      ph: 6.8,
      iron: 0.3,
      fluoride: 1.6, // Borderline high
    },
    reporter: 'Nisha Perera (Teacher)',
    isSynced: true,
  },
  {
    id: 'src-4',
    name: 'Kuruwita Hand Pump Well',
    type: 'Well',
    latitude: 6.7824,
    longitude: 80.3705,
    safetyStatus: 'Safe',
    lastTested: '2026-06-06T09:00:00Z',
    physical: {
      color: 'Clear',
      odor: 'None',
      visibleWaste: false,
      description: 'Deep tube well. Flow is steady and water tastes neutral.',
    },
    chemical: {
      ph: 7.5,
      iron: 0.05,
      fluoride: 0.2,
    },
    reporter: 'Field Officer Kamal',
    isSynced: true,
  },
  {
    id: 'src-5',
    name: 'Ratnapura School Tap',
    type: 'Tap',
    latitude: 6.6828,
    longitude: 80.3992,
    safetyStatus: 'Contaminated',
    lastTested: '2026-06-08T06:30:00Z',
    physical: {
      color: 'Clear',
      odor: 'Rotten Egg', // Sulfur presence indication
      visibleWaste: false,
      description: 'Odour issues reported from school toilet blocks plumbing.',
    },
    chemical: {
      ph: 5.5, // Highly acidic
      iron: 1.2,
      fluoride: 0.1,
    },
    reporter: 'Principal de Silva',
    isSynced: true,
  }
];

export const useWaterStore = create<WaterState>()(
  persist(
    (set, get) => ({
      waterSources: initialMockSources,
      offlineQueue: [],
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,

      setOnlineStatus: (status) => {
        set({ isOnline: status })
        // If status becomes online, trigger auto sync
        if (status) {
          get().syncQueue()
        }
      },

      addReport: (reportData) => {
        const id = `src-${Math.random().toString(36).substring(2, 9)}`
        const timestamp = new Date().toISOString()
        const isOnline = get().isOnline

        if (isOnline) {
          const newSource: WaterSource = {
            ...reportData,
            id,
            lastTested: timestamp,
            isSynced: true,
          }
          set((state) => ({
            waterSources: [newSource, ...state.waterSources],
          }))
          return { status: 'synced', report: newSource }
        } else {
          const queuedItem: QueuedReport = {
            ...reportData,
            id,
            timestamp,
          }
          set((state) => ({
            offlineQueue: [...state.offlineQueue, queuedItem],
          }))
          return { status: 'queued', report: queuedItem }
        }
      },

      syncQueue: () => {
        const queue = get().offlineQueue
        if (queue.length === 0) return

        set((state) => {
          const syncedSources: WaterSource[] = queue.map((item) => ({
            id: item.id,
            name: item.name,
            type: item.type,
            latitude: item.latitude,
            longitude: item.longitude,
            safetyStatus: item.safetyStatus,
            lastTested: item.timestamp,
            physical: item.physical,
            chemical: item.chemical,
            reporter: item.reporter,
            imageUrl: item.imageUrl,
            isSynced: true, // Marked as synced now
          }))

          return {
            waterSources: [...syncedSources, ...state.waterSources],
            offlineQueue: [],
          }
        })
      },

      clearQueue: () => {
        set({ offlineQueue: [] })
      },

      resolveSource: (id, newStatus) => {
        set((state) => ({
          waterSources: state.waterSources.map((src) =>
            src.id === id
              ? { ...src, safetyStatus: newStatus, lastTested: new Date().toISOString() }
              : src
          ),
        }))
      },
    }),
    {
      name: 'water-quality-tracker-store',
      partialize: (state) => ({
        waterSources: state.waterSources,
        offlineQueue: state.offlineQueue,
      }),
    }
  )
)
