import React, { useState, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useWaterStore } from '../store/waterStore'
import type { SafetyStatus } from '../store/waterStore'
import { MapPin, AlertTriangle, Eye, ShieldAlert, FileText, CheckCircle2, Navigation, ArrowLeft, ArrowRight, Camera } from 'lucide-react'
import { playSynthSound } from '../lib/audio'

// Zod Validation Schema matching the store structure
const reportSchema = z.object({
  name: z.string().min(3, { message: 'Source name must be at least 3 characters' }),
  type: z.enum(['Well', 'Stream', 'Tap', 'Rainwater']),
  latitude: z.number().min(-90, { message: 'Latitude must be between -90 and 90' }).max(90, { message: 'Latitude must be between -90 and 90' }),
  longitude: z.number().min(-180, { message: 'Longitude must be between -180 and 180' }).max(180, { message: 'Longitude must be between -180 and 180' }),
  physical: z.object({
    color: z.enum(['Clear', 'Turbid', 'Brown/Yellow', 'Other']),
    odor: z.enum(['None', 'Chemical', 'Rotten Egg', 'Musty/Earthy']),
    visibleWaste: z.boolean(),
    description: z.string().max(500, { message: 'Description cannot exceed 500 characters' }),
  }),
  chemical: z.object({
    ph: z.number().min(0, { message: 'pH cannot be less than 0' }).max(14, { message: 'pH cannot be greater than 14' }),
    iron: z.number().min(0, { message: 'Iron PPM cannot be negative' }),
    fluoride: z.number().min(0, { message: 'Fluoride PPM cannot be negative' }),
  }),
  reporter: z.string().min(2, { message: 'Reporter name must be at least 2 characters' }),
  imageUrl: z.string().optional(),
})

type ReportFormData = z.infer<typeof reportSchema>;

interface ReportWizardProps {
  onClose: () => void;
  onSuccess: (status: 'synced' | 'queued') => void;
}

export const ReportWizard: React.FC<ReportWizardProps> = ({ onClose, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [computedStatus, setComputedStatus] = useState<SafetyStatus>('Safe');
  const [isLocating, setIsLocating] = useState(false);
  const addReport = useWaterStore((state) => state.addReport);

  const methods = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      name: '',
      type: 'Well',
      latitude: undefined,
      longitude: undefined,
      physical: {
        color: 'Clear',
        odor: 'None',
        visibleWaste: false,
        description: '',
      },
      chemical: {
        ph: 7.0,
        iron: 0.1,
        fluoride: 0.3,
      },
      reporter: '',
      imageUrl: '',
    },
    mode: 'onChange',
  });

  const { register, watch, setValue, handleSubmit, formState: { errors, isValid }, trigger } = methods;

  const currentValues = watch();

  // Watch chemical & physical values to evaluate safety status in real-time
  const phVal = watch('chemical.ph');
  const ironVal = watch('chemical.iron');
  const fluorideVal = watch('chemical.fluoride');
  const colorVal = watch('physical.color') as 'Clear' | 'Turbid' | 'Brown/Yellow' | 'Other';
  const odorVal = watch('physical.odor') as 'None' | 'Chemical' | 'Rotten Egg' | 'Musty/Earthy';
  const wasteVal = watch('physical.visibleWaste');

  useEffect(() => {
    // Standard WHO Guidelines: pH (6.5 - 8.5), Iron (< 0.3 PPM), Fluoride (< 1.5 PPM)
    const isPhUnsafe = phVal < 6.5 || phVal > 8.5;
    const isIronUnsafe = ironVal > 0.3;
    const isFluorideUnsafe = fluorideVal > 1.5;
    const isPhysicalUnsafe = colorVal === 'Brown/Yellow' || odorVal === 'Rotten Egg' || odorVal === 'Musty/Earthy' || wasteVal === true;

    let nextStatus: SafetyStatus = 'Safe';
    if (isPhUnsafe || isIronUnsafe || isFluorideUnsafe || isPhysicalUnsafe) {
      nextStatus = 'Contaminated';
    } else if (colorVal === 'Turbid' || odorVal === 'Chemical') {
      nextStatus = 'Awaiting Test';
    }

    if (nextStatus !== computedStatus) {
      setComputedStatus(nextStatus);
      if (nextStatus === 'Contaminated') {
        playSynthSound('warning');
      } else if (nextStatus === 'Awaiting Test') {
        playSynthSound('info');
      }
    }
  }, [phVal, ironVal, fluorideVal, colorVal, odorVal, wasteVal, computedStatus]);

  const handleGetCurrentLocation = () => {
    setIsLocating(true);
    playSynthSound('click');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setValue('latitude', parseFloat(position.coords.latitude.toFixed(6)));
          setValue('longitude', parseFloat(position.coords.longitude.toFixed(6)));
          setIsLocating(false);
          playSynthSound('info');
        },
        () => {
          // Fallback mock location in rural Sri Lanka region (around Elpitiya)
          const mockLat = parseFloat((6.25 + Math.random() * 0.05).toFixed(6));
          const mockLng = parseFloat((80.18 + Math.random() * 0.05).toFixed(6));
          setValue('latitude', mockLat);
          setValue('longitude', mockLng);
          setIsLocating(false);
          playSynthSound('info');
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      // Direct mock fallback
      setValue('latitude', 6.2578);
      setValue('longitude', 80.1795);
      setIsLocating(false);
      playSynthSound('info');
    }
  };

  const handleMockImageUpload = () => {
    playSynthSound('click');
    // Generate a random high-quality water reservoir stock image based on status
    const safeImages = [
      'https://images.unsplash.com/photo-1542044896530-05d85be9b11a?w=400&q=80',
      'https://images.unsplash.com/photo-1576085898323-218337e33419?w=400&q=80'
    ];
    const contaminatedImages = [
      'https://images.unsplash.com/photo-1508873696983-2df519f0397e?w=400&q=80',
      'https://images.unsplash.com/photo-1534951474654-e0c65538e12c?w=400&q=80'
    ];

    const imageList = computedStatus === 'Contaminated' ? contaminatedImages : safeImages;
    const selectedImage = imageList[Math.floor(Math.random() * imageList.length)];
    
    setImagePreview(selectedImage);
    setValue('imageUrl', selectedImage);
  };

  const nextStep = async () => {
    playSynthSound('click');
    let stepValid = false;
    if (step === 1) {
      stepValid = await trigger(['name', 'type', 'latitude', 'longitude']);
    } else if (step === 2) {
      stepValid = await trigger(['physical.color', 'physical.odor', 'physical.visibleWaste', 'physical.description']);
    } else if (step === 3) {
      stepValid = await trigger(['chemical.ph', 'chemical.iron', 'chemical.fluoride']);
    }

    if (stepValid) {
      setStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    playSynthSound('click');
    setStep((prev) => prev - 1);
  };

  const onSubmit = (data: ReportFormData) => {
    // Add computed status
    const completeReport = {
      name: data.name,
      type: data.type,
      latitude: data.latitude,
      longitude: data.longitude,
      safetyStatus: computedStatus,
      physical: data.physical,
      chemical: data.chemical,
      reporter: data.reporter,
      imageUrl: data.imageUrl || undefined,
    };

    const res = addReport(completeReport);
    onSuccess(res.status);
    onClose();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[650px] w-full max-w-lg transition-all duration-300">
      {/* Header */}
      <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Field Report Wizard
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Step {step} of 4: {
            step === 1 ? 'Location & Type' :
            step === 2 ? 'Visual Observations' :
            step === 3 ? 'Chemical Levels' : 'Summary & Submit'
          }</p>
        </div>
        <button 
          onClick={() => { playSynthSound('click'); onClose(); }}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors duration-150 text-sm font-semibold p-1"
        >
          Cancel
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-150 dark:bg-slate-800 h-1">
        <div 
          className="bg-blue-600 h-full transition-all duration-300"
          style={{ width: `${(step / 4) * 100}%` }}
        />
      </div>

      {/* Steps Content */}
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 flex flex-col justify-between">
          <div className="space-y-5">
            {/* STEP 1: Basic Info & Geolocation */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Source Name / Location</label>
                  <input
                    type="text"
                    {...register('name')}
                    placeholder="e.g., Maho South Well #3"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                  />
                  {errors.name && <p className="text-xs text-red-500 mt-1 font-medium">{errors.name.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Source Type</label>
                    <select
                      {...register('type')}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-colors"
                    >
                      <option value="Well">Well (Tube/Open)</option>
                      <option value="Stream">Stream / River</option>
                      <option value="Tap">Community Tap</option>
                      <option value="Rainwater">Rainwater Tank</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Geolocate</label>
                    <button
                      type="button"
                      onClick={handleGetCurrentLocation}
                      disabled={isLocating}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl py-2.5 text-xs font-semibold shadow-sm transition-colors active:scale-98"
                    >
                      <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-pulse' : ''}`} />
                      {isLocating ? 'Locating...' : 'Get GPS Coordinates'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="e.g., 6.2578"
                      {...register('latitude', { valueAsNumber: true })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                    />
                    {errors.latitude && <p className="text-xs text-red-500 mt-1 font-medium">{errors.latitude.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="e.g., 80.1795"
                      {...register('longitude', { valueAsNumber: true })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                    />
                    {errors.longitude && <p className="text-xs text-red-500 mt-1 font-medium">{errors.longitude.message}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Sensory Observations */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Water Color</label>
                    <select
                      {...register('physical.color')}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-colors"
                    >
                      <option value="Clear">Clear</option>
                      <option value="Turbid">Turbid / Cloudy</option>
                      <option value="Brown/Yellow">Brown / Yellow (Rust)</option>
                      <option value="Other">Other Color</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Water Odor</label>
                    <select
                      {...register('physical.odor')}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-colors"
                    >
                      <option value="None">None</option>
                      <option value="Chemical">Chemical / Chlorine</option>
                      <option value="Rotten Egg">Rotten Egg (Sulfur)</option>
                      <option value="Musty/Earthy">Musty / Earthy</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
                  <input
                    type="checkbox"
                    id="visibleWaste"
                    {...register('physical.visibleWaste')}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                  />
                  <label htmlFor="visibleWaste" className="text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                    Presence of visible waste/debris
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Visual Notes / Description</label>
                  <textarea
                    {...register('physical.description')}
                    rows={4}
                    placeholder="e.g., Plastic garbage floating in stream, or water sits with oily film on surface..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors resize-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 3: Chemical Measurements */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 p-3.5 rounded-xl">
                  <h4 className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                    <Eye className="w-4 h-4" />
                    Field Kit Standards (WHO Limits)
                  </h4>
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 leading-relaxed">
                    pH: 6.5 - 8.5 | Iron: Max 0.3 PPM | Fluoride: Max 1.5 PPM. Status indicators update dynamically based on chemical inputs.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">pH level (0-14)</label>
                    <input
                      type="number"
                      step="0.1"
                      {...register('chemical.ph', { valueAsNumber: true })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-colors"
                    />
                    {errors.chemical?.ph && <p className="text-[10px] text-red-500 mt-1">{errors.chemical.ph.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Iron (PPM)</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('chemical.iron', { valueAsNumber: true })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-colors"
                    />
                    {errors.chemical?.iron && <p className="text-[10px] text-red-500 mt-1">{errors.chemical.iron.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Fluoride (PPM)</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('chemical.fluoride', { valueAsNumber: true })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-colors"
                    />
                    {errors.chemical?.fluoride && <p className="text-[10px] text-red-500 mt-1">{errors.chemical.fluoride.message}</p>}
                  </div>
                </div>

                {/* Safety Status Estimator badge */}
                <div className={`p-4 border rounded-xl flex items-center justify-between transition-colors ${
                  computedStatus === 'Safe' 
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50' 
                    : computedStatus === 'Contaminated' 
                    ? 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50'
                    : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50'
                }`}>
                  <div className="flex items-center gap-2.5">
                    {computedStatus === 'Safe' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : computedStatus === 'Contaminated' ? (
                      <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 animate-pulse" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    )}
                    <div>
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">Estimated Safety Rating</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Classified based on chemical thresholds</p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider border ${
                    computedStatus === 'Safe' 
                      ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50' 
                      : computedStatus === 'Contaminated'
                      ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/50'
                      : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50'
                  }`}>
                    {computedStatus}
                  </span>
                </div>
              </div>
            )}

            {/* STEP 4: Summary & Submit */}
            {step === 4 && (
              <div className="space-y-4">
                {/* Photo Simulation */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Source Image (Optional)</label>
                  {imagePreview ? (
                    <div className="relative rounded-xl overflow-hidden aspect-[16/9] border border-slate-200 dark:border-slate-800 group">
                      <img src={imagePreview} alt="Water Source Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => { setImagePreview(null); setValue('imageUrl', ''); }}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleMockImageUpload}
                      className="w-full aspect-[16/9] border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50 dark:bg-slate-950 rounded-xl flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-blue-500 dark:text-slate-400 transition-colors"
                    >
                      <Camera className="w-7 h-7" />
                      <span className="text-xs font-bold">Simulate Photo Capture</span>
                      <span className="text-[10px] text-slate-400">Generates field reference photo</span>
                    </button>
                  )}
                </div>

                {/* Reporter Field */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">Reporter Name</label>
                  <input
                    type="text"
                    {...register('reporter')}
                    placeholder="Field Officer / Resident Name"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                  />
                  {errors.reporter && <p className="text-xs text-red-500 mt-1 font-medium">{errors.reporter.message}</p>}
                </div>

                {/* Form summary */}
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-2 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    <FileText className="w-4 h-4 text-blue-500" />
                    Review Submission
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Name:</span> {currentValues.name}</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Type:</span> {currentValues.type}</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Coordinates:</span> {currentValues.latitude}, {currentValues.longitude}</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Safety:</span> {computedStatus}</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">pH:</span> {currentValues.chemical?.ph}</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Iron:</span> {currentValues.chemical?.iron} PPM</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Fluoride:</span> {currentValues.chemical?.fluoride} PPM</p>
                    <p><span className="font-semibold text-slate-700 dark:text-slate-300">Color/Odor:</span> {currentValues.physical?.color} / {currentValues.physical?.odor}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4 mt-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={prevStep}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950 px-4 py-2.5 rounded-xl shadow-sm transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            ) : (
              <div /> // Spacing block
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={nextStep}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 border border-transparent px-4 py-2.5 rounded-xl shadow-sm transition-colors active:scale-98"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!isValid}
                className={`inline-flex items-center gap-1.5 text-xs font-bold text-white px-5 py-2.5 rounded-xl shadow-md transition-all active:scale-98 ${
                  isValid 
                    ? 'bg-emerald-600 hover:bg-emerald-700 border-transparent cursor-pointer' 
                    : 'bg-slate-300 dark:bg-slate-800 text-slate-500 border-transparent cursor-not-allowed'
                }`}
              >
                Submit Report
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
