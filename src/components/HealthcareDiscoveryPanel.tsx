import { useState, useEffect, useCallback } from 'react';
import {
  ExternalLink,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  discoverHealthcare,
  SushrutaApiError,
  type ConcernCategory,
  type HealthcareDiscoveryResponse,
} from '../services/sushrutaApi';

type DiscoveryFocus =
  | 'government_programmes'
  | 'psychiatrists'
  | 'clinical_psychologists'
  | 'mental_healthcare_centres';

interface HealthcareDiscoveryPanelProps {
  regionCode: string;
  onRegionCodeChange: (region: string) => void;
  language: string;
  initialFocus?: DiscoveryFocus;
}

const CONCERN_OPTIONS: Array<{ value: ConcernCategory; label: string }> = [
  { value: 'general_wellbeing', label: 'General Wellbeing' },
  { value: 'emotional_distress', label: 'Emotional Distress' },
  { value: 'sleep_and_stress', label: 'Sleep & Stress' },
  { value: 'medical_triage_guidance', label: 'Clinical Guidance' },
  { value: 'crisis_support', label: 'Crisis Support' },
];

const FOCUS_OPTIONS: Array<{
  id: DiscoveryFocus;
  label: string;
  osmQuery: string;
  description: string;
}> = [
  {
    id: 'government_programmes',
    label: 'Government Programmes',
    osmQuery: 'mental health centre',
    description:
      'Official national and public mental health helplines and programmes returned by Sushruta.',
  },
  {
    id: 'psychiatrists',
    label: 'Psychiatrists',
    osmQuery: 'psychiatrist',
    description:
      'Medical specialists qualified to evaluate conditions and prescribe or review psychiatric medication.',
  },
  {
    id: 'clinical_psychologists',
    label: 'Clinical Psychologists',
    osmQuery: 'psychologist',
    description:
      'Licensed psychologists and therapists supporting structured psychological care and counselling.',
  },
  {
    id: 'mental_healthcare_centres',
    label: 'Mental Healthcare Centres',
    osmQuery: 'mental health clinic hospital',
    description:
      'Hospitals, community mental health clinics, and accredited outpatient care centres.',
  },
];

const REGION_OPTIONS = [
  { code: 'IN', label: 'India (IN)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
];

const OFFICIAL_PUBLIC_PROGRAMMES: Record<
  string,
  Array<{ title: string; authority: string; url: string; note: string }>
> = {
  IN: [
    {
      title: 'Tele-MANAS Portal (Ministry of Health & Family Welfare)',
      authority: 'Government of India · Official Portal',
      url: 'https://telemanas.mohfw.gov.in/',
      note: '24/7 toll-free tele-mental health service (14416 / 1-800-891-4416).',
    },
    {
      title: 'NIMHANS (National Institute of Mental Health and Neuro Sciences)',
      authority: 'Institute of National Importance · Bengaluru',
      url: 'https://nimhans.ac.in/',
      note: 'Public psychiatric, clinical psychology, and mental healthcare information.',
    },
  ],
  US: [
    {
      title: '988 Suicide & Crisis Lifeline Official Portal',
      authority: 'SAMHSA · U.S. Department of Health & Human Services',
      url: 'https://988lifeline.org/',
      note: 'Free, confidential 24/7 support by call or text at 988.',
    },
    {
      title: 'FindTreatment.gov Official Locator',
      authority: 'SAMHSA · U.S. Federal Directory',
      url: 'https://findtreatment.gov/',
      note: 'Official government locator for licensed mental health and care facilities.',
    },
  ],
  GB: [
    {
      title: 'NHS Mental Health Services Directory',
      authority: 'UK National Health Service',
      url: 'https://www.nhs.uk/mental-health/',
      note: 'Official NHS talking therapies, urgent helplines, and local triage (111).',
    },
  ],
};

export function HealthcareDiscoveryPanel({
  regionCode,
  onRegionCodeChange,
  language,
  initialFocus = 'government_programmes',
}: HealthcareDiscoveryPanelProps) {
  const [concernCategory, setConcernCategory] =
    useState<ConcernCategory>('general_wellbeing');
  const [focus, setFocus] = useState<DiscoveryFocus>(initialFocus);
  const [cityQuery, setCityQuery] = useState('');
  const [geoCoords, setGeoCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const [data, setData] = useState<HealthcareDiscoveryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadResources = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await discoverHealthcare(
          {
            concern_category: concernCategory,
            region_code: regionCode || null,
            language: language === 'auto' ? 'en' : language,
          },
          signal
        );
        setData(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof SushrutaApiError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage(
            'Unable to reach the healthcare discovery endpoint right now.'
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [concernCategory, language, regionCode]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadResources(controller.signal);
    return () => controller.abort();
  }, [loadResources]);

  const handleRequestLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus(
        'Browser geolocation is not supported here. You can enter a city or region manually.'
      );
      return;
    }
    setIsLocating(true);
    setGeoStatus(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        setGeoCoords({
          lat: Number(position.coords.latitude.toFixed(4)),
          lon: Number(position.coords.longitude.toFixed(4)),
        });
        setGeoStatus(
          'Location shared locally in your browser only—never stored or uploaded.'
        );
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus(
            'Location permission was declined. You can still browse verified national programmes or type a city.'
          );
        } else {
          setGeoStatus(
            'Unable to determine your location right now. You can enter a city manually.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleClearLocation = () => {
    setGeoCoords(null);
    setCityQuery('');
    setGeoStatus('Voluntary location cleared from browser memory.');
  };

  const activeFocus =
    FOCUS_OPTIONS.find((item) => item.id === focus) ?? FOCUS_OPTIONS[0];

  const buildDirectorySearchUrl = (queryTerm: string) => {
    const trimmedCity = cityQuery.trim();
    const locationPart = trimmedCity
      ? ` ${trimmedCity}`
      : geoCoords
        ? ''
        : ` ${regionCode}`;
    const encoded = encodeURIComponent(`${queryTerm}${locationPart}`);
    if (geoCoords && !trimmedCity) {
      return `https://www.openstreetmap.org/search?query=${encoded}#map=13/${geoCoords.lat}/${geoCoords.lon}`;
    }
    return `https://www.openstreetmap.org/search?query=${encoded}`;
  };

  const publicProgrammes =
    OFFICIAL_PUBLIC_PROGRAMMES[regionCode.toUpperCase()] ?? [];

  return (
    <div className="flex flex-col gap-8">
      {/* Intro & Strict Boundary Header */}
      <div className="flex flex-col gap-3">
        <p className="font-mono-label text-[11px] font-semibold text-[#1450D8]">
          HEALTHCARE DISCOVERY · VERIFIED PATHWAYS ONLY
        </p>
        <h2 className="font-display font-bold text-[26px] sm:text-[32px] leading-[1.12] tracking-[-0.02em] text-white text-balance">
          Connect with qualified human care.
        </h2>
        <p className="text-[14.5px] sm:text-[15px] leading-[1.6] text-zinc-400 max-w-[680px]">
          Sushruta never fabricates doctor names, clinic addresses, phone
          numbers, or appointment availability. Below are verified public
          helplines from the backend and official directory pathways.
        </p>
      </div>

      {/* Controls: Region, Concern, Voluntary Location */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white/[0.03] p-5 sm:p-6">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="sushruta-region-select"
            className="font-mono-label text-[10px] font-semibold text-zinc-400"
          >
            Region / Country
          </label>
          <select
            id="sushruta-region-select"
            value={regionCode}
            onChange={(e) => onRegionCodeChange(e.target.value)}
            className="h-11 bg-black border border-white/15 px-3 text-[14px] text-white focus:outline-none focus:border-[#1450D8]"
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="sushruta-concern-select"
            className="font-mono-label text-[10px] font-semibold text-zinc-400"
          >
            Support Context
          </label>
          <select
            id="sushruta-concern-select"
            value={concernCategory}
            onChange={(e) =>
              setConcernCategory(e.target.value as ConcernCategory)
            }
            className="h-11 bg-black border border-white/15 px-3 text-[14px] text-white focus:outline-none focus:border-[#1450D8]"
          >
            {CONCERN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="sushruta-city-input"
            className="font-mono-label text-[10px] font-semibold text-zinc-400"
          >
            Optional City / Area (Local Only)
          </label>
          <input
            id="sushruta-city-input"
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="e.g., Kolkata, Bengaluru, Delhi"
            className="h-11 bg-black border border-white/15 px-3 text-[14px] text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#1450D8]"
          />
        </div>

        <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRequestLocation}
              disabled={isLocating}
              className="h-10 px-4 bg-white/[0.06] hover:bg-white/[0.12] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <MapPin className="w-4 h-4 text-[#1450D8]" />
              <span>
                {isLocating
                  ? 'Requesting permission...'
                  : geoCoords
                    ? `Location active (${geoCoords.lat}, ${geoCoords.lon})`
                    : 'Share location voluntarily'}
              </span>
            </button>

            {(geoCoords || cityQuery) && (
              <button
                type="button"
                onClick={handleClearLocation}
                className="h-10 px-3 text-[12px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                Clear location
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void loadResources()}
            disabled={isLoading}
            className="h-10 px-4 bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 hover:text-white font-mono-label text-[10.5px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            <span>Refresh verified resources</span>
          </button>
        </div>

        {geoStatus && (
          <p className="md:col-span-3 text-[12.5px] text-zinc-400">
            {geoStatus}
          </p>
        )}
      </div>

      {/* Category Switcher */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Healthcare discovery focus"
      >
        {FOCUS_OPTIONS.map((item) => {
          const active = item.id === focus;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFocus(item.id)}
              className={`h-10 px-4 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#1450D8] text-white'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Focus Explanation + Voluntary External Public Map Lookup */}
      <div className="bg-white/[0.03] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="max-w-[620px]">
          <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-1.5">
            CARE PATHWAY · {activeFocus.label.toUpperCase()}
          </p>
          <p className="text-[14px] leading-[1.6] text-zinc-300">
            {activeFocus.description}
          </p>
        </div>

        <a
          href={buildDirectorySearchUrl(activeFocus.osmQuery)}
          target="_blank"
          rel="noopener noreferrer"
          className="h-10 px-4 bg-white text-zinc-950 hover:bg-zinc-200 text-[13px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Search public map</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Error State */}
      {errorMessage && (
        <div
          role="alert"
          className="bg-white/[0.05] border border-white/15 p-5 text-[14px] text-white flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-[#1450D8] shrink-0 mt-0.5" />
          <div>
            <p className="font-medium mb-1">
              Unable to load backend healthcare directory
            </p>
            <p className="text-zinc-400 text-[13.5px]">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Backend Verified Resources */}
      {data && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-label text-[10.5px] font-semibold text-zinc-500">
              BACKEND VERIFIED RESOURCES · REGION {data.region_code}
            </p>
            <p className="text-[12.5px] text-zinc-400">{data.guidance_note}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.resources.map((resource) => (
              <div
                key={resource.id}
                className="bg-white/[0.03] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="font-mono-label text-[10px] font-semibold text-[#1450D8] mb-2">
                    {resource.category.replace(/_/g, ' ')} ·{' '}
                    {resource.region_code}
                  </p>
                  <h3 className="font-display font-semibold text-[18px] text-white mb-2">
                    {resource.title}
                  </h3>
                  <p className="text-[13.5px] leading-[1.6] text-zinc-400">
                    {resource.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex flex-col gap-1 text-[13px]">
                  <p className="text-white font-medium inline-flex items-center gap-2">
                    <PhoneCall className="w-3.5 h-3.5 text-[#1450D8] shrink-0" />
                    <span>{resource.contact}</span>
                  </p>
                  <p className="text-zinc-500 text-[12px]">
                    Availability: {resource.availability}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Official Public Government / National Portals */}
      {publicProgrammes.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="font-mono-label text-[10.5px] font-semibold text-zinc-500">
            OFFICIAL PUBLIC PROGRAMMES · VERIFY DIRECTLY
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publicProgrammes.map((prog) => (
              <a
                key={prog.url}
                href={prog.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white/[0.02] hover:bg-white/[0.06] p-5 flex flex-col justify-between gap-3 transition-colors"
              >
                <div>
                  <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-1.5">
                    {prog.authority}
                  </p>
                  <h4 className="font-display font-semibold text-[16px] text-white group-hover:text-[#60A5FA] transition-colors flex items-center justify-between gap-2">
                    <span>{prog.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </h4>
                </div>
                <p className="text-[13px] text-zinc-400 leading-[1.55]">
                  {prog.note}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
