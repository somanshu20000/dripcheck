import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  AiRecommendation,
  ClosetItem,
  ColorGroup,
  Category,
  DailyCache,
  SkinTone,
  StyleVibe,
  UserProfile,
  Vibe,
  WeatherInfo,
} from './types'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { STOCK_WARDROBE } from './stockWardrobe'
import Onboarding from './Onboarding'

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES: Category[] = ['Top', 'Bottom', 'Outerwear', 'Shoes']

const CATEGORY_LABELS: Record<Category, string> = {
  Top: 'Tops', Bottom: 'Bottoms', Outerwear: 'Outerwear', Shoes: 'Shoes',
}

const COLOR_GROUPS: { id: ColorGroup; label: string }[] = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'warm',    label: 'Warm' },
  { id: 'cool',    label: 'Cool' },
  { id: 'accent',  label: 'Accent' },
]

const BODY_TYPES = ['Slim', 'Athletic', 'Average', 'Broad', 'Plus'] as const

const HEIGHT_RANGES: Array<{ value: string; label: string }> = [
  { value: "Under 5'4\"", label: "Under 5'4\"" },
  { value: "5'4\"–5'8\"", label: "5'4\" – 5'8\"" },
  { value: "5'9\"–6'0\"", label: "5'9\" – 6'0\"" },
  { value: "Over 6'0\"",  label: "Over 6'0\"" },
]

const SKIN_TONES: Array<{ id: SkinTone; label: string; hex: string }> = [
  { id: 'Fair',   label: 'Fair',   hex: '#FDDBB4' },
  { id: 'Light',  label: 'Light',  hex: '#EEC99A' },
  { id: 'Medium', label: 'Medium', hex: '#C68642' },
  { id: 'Olive',  label: 'Olive',  hex: '#A47830' },
  { id: 'Tan',    label: 'Tan',    hex: '#7D4A25' },
  { id: 'Deep',   label: 'Deep',   hex: '#3B1A0A' },
]

const STYLE_VIBES: StyleVibe[] = [
  'Casual', 'Streetwear', 'Smart-Casual', 'Formal', 'Minimal', 'Bold',
]

const DEFAULT_PROFILE: UserProfile = {
  bodyType: '', heightRange: '', skinTone: '', styleVibes: [],
}

const VIBES_CONFIG: Array<{ id: Vibe; descriptor: string }> = [
  { id: 'Confident',  descriptor: 'Structured. High contrast. Commands attention.' },
  { id: 'Chill',      descriptor: 'Loose. Muted. Zero effort, looks intentional.' },
  { id: 'Sharp',      descriptor: 'Clean lines. Precise. Nothing out of place.' },
  { id: 'Attractive', descriptor: 'Body-aligned. Skin-tone complement. Draws people in.' },
  { id: 'Effortless', descriptor: "Soft layers. Balanced tones. Like you didn't try." },
]

const VIBE_RULES: Record<Vibe, string> = {
  Confident:  'structured fits, darker tones, higher contrast',
  Chill:      'loose silhouettes, muted colors, relaxed proportions',
  Sharp:      'clean lines, monochromatic or minimal palette, precise fit',
  Attractive: 'body-aligned fits, skin-tone complementing colors, balanced contrast',
  Effortless: 'soft fabrics, layered neutrals, low contrast, relaxed but intentional',
}

const COLOR_BLOCK: Record<ColorGroup, string> = {
  neutral: 'bg-slate-200',
  cool:    'bg-blue-100',
  warm:    'bg-amber-100',
  accent:  'bg-violet-100',
}

// ─── Utility functions ────────────────────────────────────────────────────────

function generateId(): string {
  return crypto.randomUUID()
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

function yesterdayStr(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}

function readDailyCache(): DailyCache | null {
  try {
    const raw = localStorage.getItem('dripcheck_daily')
    return raw ? (JSON.parse(raw) as DailyCache) : null
  } catch {
    return null
  }
}

function getWeatherBucket(tempC: number): WeatherInfo['bucket'] {
  if (tempC <= 10) return 'cold'
  if (tempC >= 24) return 'warm'
  return 'mild'
}

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

async function fetchWeatherForLocation(): Promise<WeatherInfo | null> {
  if (!navigator.geolocation) return null
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false, timeout: 10000,
    })
  })
  const { latitude, longitude } = position.coords
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json() as { current?: { temperature_2m?: number } }
  const temp = data.current?.temperature_2m
  if (typeof temp !== 'number') return null
  return { temperatureC: temp, condition: 'Local weather', bucket: getWeatherBucket(temp) }
}

// ─── Shared AI helpers ────────────────────────────────────────────────────────

function buildStylePrompt(
  closetItems: ClosetItem[],
  profile: UserProfile,
  vibe: Vibe | null,
  extraInstructions = '',
): string {
  const closetSummary = closetItems
    .map((item) => {
      const stockNote = item.isStock ? ' [generic placeholder — adjust confidence accordingly]' : ''
      return `- [${item.category}] ${item.label || 'Unlabeled item'} (color mood: ${item.colorGroup})${stockNote}`
    })
    .join('\n')

  const profileParts = [
    profile.bodyType    ? `Body type: ${profile.bodyType}`                    : null,
    profile.heightRange ? `Height: ${profile.heightRange}`                    : null,
    profile.skinTone    ? `Skin tone: ${profile.skinTone}`                    : null,
    profile.styleVibes.length ? `Style vibes: ${profile.styleVibes.join(', ')}` : null,
  ].filter(Boolean)

  const profileSummary = profileParts.length > 0
    ? profileParts.join('\n')
    : 'No profile set — recommend versatile, universally flattering combinations.'

  const vibeSection = vibe
    ? `\nTARGET VIBE: ${vibe}\nEmotion styling rules: ${VIBE_RULES[vibe]}\nBuild outfits that achieve the perception of ${vibe}. Explain specifically how each piece contributes to that perception — silhouette, color contrast, fit relative to body type.\n`
    : ''

  return `You are a professional personal stylist. Given this person's style profile and wardrobe, recommend exactly 3 outfit combinations.
${vibeSection}
PERSON PROFILE:
${profileSummary}

WARDROBE (these are the only items available):
${closetSummary}
${extraInstructions}
Requirements:
- Only use items that appear in the wardrobe above
- For each outfit, reference the exact item names/labels from the wardrobe
- Explain specifically WHY each outfit works for this person's body type, skin tone, and style vibe — be direct and personal, not generic
- Assign confidence: first outfit is "Great Pick", second is "Solid Choice", third is "Try This"

Respond ONLY with a valid JSON array — no markdown fences, no text outside the JSON:
[
  {"combo": ["exact item name", "exact item name"], "why": "specific reason this works for them", "confidence": "Great Pick"},
  {"combo": ["exact item name", "exact item name"], "why": "specific reason this works for them", "confidence": "Solid Choice"},
  {"combo": ["exact item name", "exact item name"], "why": "specific reason this works for them", "confidence": "Try This"}
]`
}

async function callAiApi(
  apiKey: string,
  userMessage: string,
  model = 'gpt-4o-mini',
): Promise<AiRecommendation[]> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 1000,
      messages: [{ role: 'user', content: userMessage }],
    }),
  })
  if (!response.ok) {
    const errData = (await response.json().catch(() => ({}))) as { error?: { message?: string } }
    throw new Error(errData?.error?.message ?? `API error ${response.status}`)
  }
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
  const text = data.choices?.[0]?.message?.content ?? ''
  const jsonMatch = text.match(/\[[\s\S]*\]/)
  if (!jsonMatch) throw new Error('Could not parse the AI response. Try again.')
  return (JSON.parse(jsonMatch[0]) as AiRecommendation[]).slice(0, 3)
}

// ─── App component ────────────────────────────────────────────────────────────

function App() {
  // ── Core state ────────────────────────────────────────────────────────────

  const [closet, setCloset] = useState<ClosetItem[]>(() => {
    try {
      const saved = localStorage.getItem('dripcheck_closet')
      return saved ? (JSON.parse(saved) as ClosetItem[]) : STOCK_WARDROBE
    } catch {
      return STOCK_WARDROBE
    }
  })

  const [uploading, setUploading] = useState(false)
  const [weather, setWeather] = useState<WeatherInfo | null>(null)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Navigation ────────────────────────────────────────────────────────────

  const [activeTab, setActiveTab] = useState<'today' | 'closet' | 'profile'>('today')

  // ── Profile state ─────────────────────────────────────────────────────────

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('dripcheck_profile')
      return saved ? (JSON.parse(saved) as UserProfile) : DEFAULT_PROFILE
    } catch {
      return DEFAULT_PROFILE
    }
  })
  const [editingProfile, setEditingProfile] = useState(false)

  // ── AI state ──────────────────────────────────────────────────────────────

  const [aiRecommendations, setAiRecommendations] = useState<AiRecommendation[]>([])
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  // ── Vibe state ────────────────────────────────────────────────────────────

  const [selectedVibe, setSelectedVibe] = useState<Vibe | null>(null)

  // ── Daily state ───────────────────────────────────────────────────────────

  const [dailyRecs, setDailyRecs] = useState<AiRecommendation[]>(() => {
    const cache = readDailyCache()
    if (!cache || cache.date !== todayStr() || cache.dismissed) return []
    return cache.recommendations ?? []
  })
  const [dailyLoading, setDailyLoading] = useState(false)
  const [dailyDismissed, setDailyDismissed] = useState(() => {
    const cache = readDailyCache()
    return cache?.date === todayStr() && (cache.dismissed ?? false)
  })

  // ── Streak state ──────────────────────────────────────────────────────────

  const [streak, setStreak] = useState(0)

  // ── Onboarding state ──────────────────────────────────────────────────────

  const [showOnboarding, setShowOnboarding] = useState(
    () => !localStorage.getItem('dripcheck_onboarded'),
  )
  const [onboardingLoading, setOnboardingLoading] = useState(false)

  // ── Misc ──────────────────────────────────────────────────────────────────

  const [lookbookExpanded, setLookbookExpanded] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // ── Effects ───────────────────────────────────────────────────────────────

  useEffect(() => {
    localStorage.setItem('dripcheck_profile', JSON.stringify(profile))
  }, [profile])

  useEffect(() => {
    localStorage.setItem('dripcheck_closet', JSON.stringify(closet))
  }, [closet])

  // Streak logic on mount
  useEffect(() => {
    const today = todayStr()
    const yest = yesterdayStr()
    try {
      const raw = localStorage.getItem('dripcheck_streak')
      const data = raw ? (JSON.parse(raw) as { count: number; lastDate: string }) : null
      let newCount = 1
      if (data) {
        if (data.lastDate === today) { setStreak(data.count); return }
        else if (data.lastDate === yest) newCount = data.count + 1
      }
      localStorage.setItem('dripcheck_streak', JSON.stringify({ count: newCount, lastDate: today }))
      setStreak(newCount)
    } catch {
      setStreak(1)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Daily suggestion effect — fires when closet changes
  useEffect(() => {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined
    if (!apiKey || closet.length < 3) return

    const today = todayStr()
    const cache = readDailyCache()

    if (cache?.date === today && (cache.recommendations?.length ?? 0) > 0) {
      if (!cache.dismissed) setDailyRecs(cache.recommendations)
      return
    }

    const vibeToUse: Vibe = cache?.vibe ?? 'Confident'
    let cancelled = false
    setDailyLoading(true)

    const prompt = buildStylePrompt(closet, profile, vibeToUse)

    fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`API error ${response.status}`)
        const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
        const text = data.choices?.[0]?.message?.content ?? ''
        const jsonMatch = text.match(/\[[\s\S]*\]/)
        if (!jsonMatch) throw new Error('Parse error')
        const recs = (JSON.parse(jsonMatch[0]) as AiRecommendation[]).slice(0, 3)
        if (cancelled) return
        const daily: DailyCache = { date: today, vibe: vibeToUse, recommendations: recs }
        localStorage.setItem('dripcheck_daily', JSON.stringify(daily))
        setDailyRecs(recs)
      })
      .catch((e: unknown) => {
        if (!cancelled) console.error('Daily suggestions failed silently:', e)
      })
      .finally(() => {
        if (!cancelled) setDailyLoading(false)
      })

    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closet])

  // ── Memos ─────────────────────────────────────────────────────────────────

  const closetByCategory = useMemo(
    () => CATEGORIES.reduce(
      (acc, cat) => ({ ...acc, [cat]: closet.filter((i) => i.category === cat) }),
      {} as Record<Category, ClosetItem[]>,
    ),
    [closet],
  )

  const closetItemByName = useMemo(() => {
    const map = new Map<string, ClosetItem>()
    closet.forEach((item) => { if (item.label) map.set(item.label.toLowerCase(), item) })
    return map
  }, [closet])

  const isBackendReady = isSupabaseConfigured()

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const form = event.currentTarget
    const fileInput    = form.elements.namedItem('image')      as HTMLInputElement
    const categoryInput = form.elements.namedItem('category')  as HTMLSelectElement
    const colorInput   = form.elements.namedItem('colorGroup') as HTMLSelectElement
    const labelInput   = form.elements.namedItem('label')      as HTMLInputElement

    const file       = fileInput.files?.[0]
    const category   = categoryInput.value as Category
    const colorGroup = colorInput.value as ColorGroup
    const label      = labelInput.value.trim()

    if (!file)       { setError('Please select an image.'); return }
    if (!category)   { setError('Please choose a category.'); return }
    if (!colorGroup) { setError('Please choose a color mood.'); return }

    setUploading(true)
    try {
      let publicUrl: string
      if (supabase && isBackendReady) {
        const bucket = import.meta.env.VITE_SUPABASE_BUCKET as string | undefined
        if (!bucket) throw new Error('Supabase bucket is not configured.')
        const fileExt = file.name.split('.').pop()
        const path = `closet/${generateId()}.${fileExt}`
        const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file)
        if (uploadError) throw uploadError
        const { data } = supabase.storage.from(bucket).getPublicUrl(path)
        publicUrl = data.publicUrl
      } else {
        publicUrl = URL.createObjectURL(file)
      }
      const newItem: ClosetItem = {
        id: generateId(), imageUrl: publicUrl, category, colorGroup, label,
        createdAt: new Date().toISOString(),
      }
      setCloset((prev) => [newItem, ...prev])
      form.reset()
    } catch (e) {
      console.error(e)
      setError('Upload failed. Check your Supabase settings or try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleFetchWeather = async () => {
    setWeatherLoading(true)
    setError(null)
    try {
      const result = await fetchWeatherForLocation()
      if (!result) { setError('Could not fetch weather for your location.'); return }
      setWeather(result)
    } catch (e) {
      console.error(e)
      setError('Weather lookup failed.')
    } finally {
      setWeatherLoading(false)
    }
  }

  const toggleVibe = (vibe: StyleVibe) => {
    setProfile((prev) => ({
      ...prev,
      styleVibes: prev.styleVibes.includes(vibe)
        ? prev.styleVibes.filter((v) => v !== vibe)
        : [...prev.styleVibes, vibe],
    }))
  }

  const handleVibeChange = (vibe: Vibe) => {
    setSelectedVibe(vibe)
    setAiRecommendations([])
    setAiError(null)
  }

  const handleAiStyle = async () => {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined
    if (!apiKey) { setAiError('Add VITE_OPENAI_API_KEY to your .env file to use AI Stylist.'); return }
    if (!selectedVibe) { setAiError('Pick a vibe above to get personalized recommendations.'); return }
    if (closet.length < 3) { setAiError('Add at least 3 clothing items so the AI has something to work with.'); return }

    setAiLoading(true)
    setAiError(null)
    setAiRecommendations([])
    try {
      const prompt = buildStylePrompt(closet, profile, selectedVibe)
      const recs = await callAiApi(apiKey, prompt, 'gpt-4o-mini')
      setAiRecommendations(recs)
    } catch (e) {
      console.error(e)
      setAiError(e instanceof Error ? e.message : 'AI Stylist failed. Check your API key and try again.')
    } finally {
      setAiLoading(false)
    }
  }

  const handleRating = (idx: number, value: 'up' | 'down') => {
    setAiRecommendations((prev) =>
      prev.map((rec, i) => i === idx ? { ...rec, rating: rec.rating === value ? undefined : value } : rec),
    )
  }

  const handleRefineWithFeedback = async () => {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined
    if (!apiKey) { setAiError('Add VITE_OPENAI_API_KEY to your .env file.'); return }
    setAiLoading(true)
    setAiError(null)

    const liked    = aiRecommendations.filter((r) => r.rating === 'up').map((r) => `  • ${r.combo.join(' + ')}`).join('\n')
    const disliked = aiRecommendations.filter((r) => r.rating === 'down').map((r) => `  • ${r.combo.join(' + ')}`).join('\n')
    const feedbackBlock = [
      liked    ? `LIKED — keep this direction:\n${liked}`        : null,
      disliked ? `DISLIKED — steer away from this:\n${disliked}` : null,
    ].filter(Boolean).join('\n\n')
    const extra = `\nFEEDBACK ON PREVIOUS RECOMMENDATIONS:\n${feedbackBlock}\n\nNow recommend exactly 3 NEW outfit combinations that build on what the user liked and avoid what they disliked.`

    try {
      const prompt = buildStylePrompt(closet, profile, selectedVibe, extra)
      const recs = await callAiApi(apiKey, prompt, 'gpt-4o-mini')
      setAiRecommendations(recs)
    } catch (e) {
      console.error(e)
      setAiError(e instanceof Error ? e.message : 'Refinement failed.')
    } finally {
      setAiLoading(false)
    }
  }

  const handleDismissDaily = () => {
    const cache = readDailyCache()
    const updated: DailyCache = {
      date: todayStr(), vibe: cache?.vibe,
      recommendations: cache?.recommendations ?? [], dismissed: true,
    }
    localStorage.setItem('dripcheck_daily', JSON.stringify(updated))
    setDailyDismissed(true)
  }

  const handleOnboardingComplete = async (vibe: Vibe, partialProfile: Partial<UserProfile>) => {
    setSelectedVibe(vibe)
    const mergedProfile: UserProfile = { ...profile, ...partialProfile }
    setProfile(mergedProfile)
    setOnboardingLoading(true)
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined
    if (apiKey && closet.length >= 3) {
      try {
        const prompt = buildStylePrompt(closet, mergedProfile, vibe)
        const recs = await callAiApi(apiKey, prompt, 'gpt-4o-mini')
        setAiRecommendations(recs)
      } catch (e) {
        console.error('Onboarding AI call failed:', e)
      }
    }
    localStorage.setItem('dripcheck_onboarded', 'true')
    setOnboardingLoading(false)
    setShowOnboarding(false)
  }

  const handleTryAnotherVibe = () => {
    setSelectedVibe(null)
    setAiRecommendations([])
    setAiError(null)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ── Derived ───────────────────────────────────────────────────────────────

  const displayRec: AiRecommendation | null =
    aiRecommendations[0] ?? (!dailyDismissed ? dailyRecs[0] : null) ?? null

  // ── Onboarding ────────────────────────────────────────────────────────────

  if (showOnboarding) {
    return <Onboarding isLoading={onboardingLoading} onComplete={handleOnboardingComplete} />
  }

  // ── Main render ───────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-screen justify-center bg-white">
      <div className="relative flex w-full max-w-[430px] flex-col bg-white">

        {/* ── Scrollable content ── */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pt-8 pb-24">

          {/* ════════════════ TODAY SCREEN ════════════════ */}
          {activeTab === 'today' && (
            <div className="flex flex-col gap-6">

              {/* Greeting row */}
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-1.5">
                  <p className="text-sm text-slate-400">{getGreeting()}</p>
                  {streak >= 2 && (
                    <span className="inline-flex w-fit items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-medium text-orange-600">
                      🔥 {streak}-day streak
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300">
                  DripCheck
                </span>
              </div>

              {/* Headline */}
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                How do you want to<br />show up today?
              </h1>

              {/* Vibe cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {VIBES_CONFIG.map(({ id, descriptor }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleVibeChange(id)}
                    className={`flex flex-col gap-1 rounded-2xl border px-5 py-5 text-left transition-all ${
                      selectedVibe === id
                        ? 'border-transparent bg-slate-900 shadow-lg'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <span className={`text-lg font-semibold ${selectedVibe === id ? 'text-white' : 'text-slate-900'}`}>
                      {id}
                    </span>
                    <span className={`text-xs ${selectedVibe === id ? 'text-slate-300' : 'text-slate-400'}`}>
                      {descriptor}
                    </span>
                  </button>
                ))}
              </div>

              {/* Weather link */}
              <button
                type="button"
                onClick={handleFetchWeather}
                disabled={weatherLoading}
                className="self-start text-xs text-slate-400 transition hover:text-slate-600 disabled:opacity-60"
              >
                {weatherLoading
                  ? '📍 Locating...'
                  : weather
                    ? `📍 ${Math.round(weather.temperatureC)}°C · ${weather.bucket}`
                    : '📍 Use local weather'}
              </button>

              {/* CTA — only when vibe selected */}
              {selectedVibe && (
                <button
                  type="button"
                  onClick={handleAiStyle}
                  disabled={aiLoading}
                  className="w-full rounded-2xl bg-slate-900 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {aiLoading ? 'Styling you...' : 'Get My Outfit →'}
                </button>
              )}

              {/* Daily loading spinner */}
              {dailyLoading && dailyRecs.length === 0 && aiRecommendations.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
                  <p className="text-sm text-slate-400">Getting today's look...</p>
                </div>
              )}

              {/* AI error */}
              {aiError && (
                <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {aiError}
                </div>
              )}

              {/* TODAY'S LOOK card */}
              {displayRec && (
                <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

                  {/* Card header */}
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Today's Look
                    </p>
                    {aiRecommendations.length === 0 && (
                      <button
                        type="button"
                        onClick={handleDismissDaily}
                        className="text-[10px] text-slate-300 transition hover:text-slate-500"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Item blocks — 3 across */}
                  <div className="grid grid-cols-3 gap-2">
                    {displayRec.combo.slice(0, 3).map((name, i) => {
                      const item = closetItemByName.get(name.toLowerCase())
                      return (
                        <div key={i} className="flex flex-col gap-1">
                          <div className={`aspect-square w-full overflow-hidden rounded-xl ${item ? COLOR_BLOCK[item.colorGroup] : 'bg-slate-100'}`}>
                            {item?.imageUrl ? (
                              <img src={item.imageUrl} alt={name} className="h-full w-full object-cover" />
                            ) : null}
                          </div>
                          <p className="truncate text-[10px] text-slate-500">{name}</p>
                        </div>
                      )
                    })}
                  </div>

                  {/* Why it works */}
                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Why it works
                    </p>
                    <p className="line-clamp-2 text-sm text-slate-600">{displayRec.why}</p>
                  </div>

                  {/* Rating row */}
                  <div className="flex items-center gap-3 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleRating(0, 'up')}
                      className={`rounded-full px-3 py-2 text-base transition-all ${
                        aiRecommendations[0]?.rating === 'up'
                          ? 'bg-emerald-100 ring-1 ring-emerald-300'
                          : 'border border-slate-200 bg-white opacity-60 hover:opacity-100'
                      }`}
                    >
                      👍
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRating(0, 'down')}
                      className={`rounded-full px-3 py-2 text-base transition-all ${
                        aiRecommendations[0]?.rating === 'down'
                          ? 'bg-rose-100 ring-1 ring-rose-300'
                          : 'border border-slate-200 bg-white opacity-60 hover:opacity-100'
                      }`}
                    >
                      👎
                    </button>
                    <button
                      type="button"
                      onClick={handleTryAnotherVibe}
                      className="ml-auto text-xs text-slate-400 transition hover:text-slate-700"
                    >
                      Try another vibe
                    </button>
                  </div>

                  {/* Refine with feedback */}
                  {aiRecommendations.some((r) => r.rating !== undefined) && (
                    <button
                      type="button"
                      onClick={handleRefineWithFeedback}
                      disabled={aiLoading}
                      className="w-full rounded-xl border border-violet-200 bg-violet-50 py-2.5 text-xs font-medium text-violet-700 transition hover:bg-violet-100 disabled:opacity-60"
                    >
                      {aiLoading ? 'Refining...' : 'Refine with feedback →'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ════════════════ CLOSET SCREEN ════════════════ */}
          {activeTab === 'closet' && (
            <div className="flex flex-col gap-6">

              {/* Header */}
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Closet</h1>
                <p className="mt-1 text-sm text-slate-400">{closet.length} items</p>
              </div>

              {/* Upload form */}
              <form
                onSubmit={handleUpload}
                className="flex flex-col gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  📷 Add Item
                </p>
                <input
                  name="image"
                  type="file"
                  accept="image/*"
                  className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-[11px] file:font-medium file:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    name="category"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                  >
                    <option value="">Category</option>
                    {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                  <select
                    name="colorGroup"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                  >
                    <option value="">Color mood</option>
                    {COLOR_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                  </select>
                </div>
                <input
                  name="label"
                  placeholder="Label (e.g. White tee, Black jeans)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 placeholder:text-slate-300 focus:border-slate-900 focus:outline-none"
                />
                {error && <p className="text-xs text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-60"
                >
                  {uploading ? 'Uploading...' : 'Add to Closet'}
                </button>
              </form>

              {/* Category sections — horizontal scroll */}
              {CATEGORIES.map((category) => {
                const items = closetByCategory[category]
                if (items.length === 0) return null
                return (
                  <div key={category}>
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        {CATEGORY_LABELS[category]}
                      </p>
                      <span className="text-[11px] text-slate-300">{items.length}</span>
                    </div>
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {items.map((item) => (
                        <div key={item.id} className="flex w-20 flex-shrink-0 flex-col gap-1">
                          <div className={`relative aspect-square w-20 overflow-hidden rounded-xl ${item.imageUrl ? '' : COLOR_BLOCK[item.colorGroup]}`}>
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.label || item.category}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center p-1 text-center text-[9px] text-slate-500">
                                {item.label || item.category}
                              </div>
                            )}
                            {item.isStock && (
                              <span className="pointer-events-none absolute right-1 top-1 rounded-full bg-slate-600/70 px-1.5 py-0.5 text-[8px] font-medium text-white backdrop-blur">
                                Generic
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[10px] text-slate-500">
                            {item.label || item.category}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}

              {/* Saved Looks */}
              <div>
                <button
                  type="button"
                  onClick={() => setLookbookExpanded((x) => !x)}
                  className="mb-3 flex w-full items-center justify-between"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Saved Looks
                  </p>
                  <span className="text-xs text-slate-300">
                    {lookbookExpanded ? '↑ Hide' : 'Coming soon'}
                  </span>
                </button>
                {lookbookExpanded && (
                  <div className="flex items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-8 text-sm text-slate-300">
                    No saved looks yet
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ════════════════ PROFILE SCREEN ════════════════ */}
          {activeTab === 'profile' && (
            <div className="flex flex-col gap-6">

              {/* Header */}
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Fit Profile</h1>

              {/* Summary */}
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                {([
                  { label: 'Height', value: profile.heightRange || 'Not set' },
                  { label: 'Body',   value: profile.bodyType    || 'Not set' },
                  { label: 'Skin',   value: profile.skinTone    || 'Not set' },
                  { label: 'Vibes',  value: profile.styleVibes.length ? profile.styleVibes.join(', ') : 'Not set' },
                ] as const).map(({ label, value }) => (
                  <div key={label} className="flex items-baseline justify-between gap-4">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      {label}
                    </span>
                    <span className="text-sm text-slate-700">{value}</span>
                  </div>
                ))}
              </div>

              {/* Edit toggle */}
              <button
                type="button"
                onClick={() => setEditingProfile((x) => !x)}
                className="w-full rounded-2xl border border-slate-200 bg-white py-3 text-sm font-medium text-slate-700 transition hover:border-slate-900"
              >
                {editingProfile ? 'Done editing' : 'Edit Profile'}
              </button>

              {/* Edit form */}
              {editingProfile && (
                <div className="flex flex-col gap-6">

                  {/* Body Type */}
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Body Type
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {BODY_TYPES.map((bt) => (
                        <button
                          key={bt}
                          type="button"
                          onClick={() => setProfile((prev) => ({ ...prev, bodyType: bt }))}
                          className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                            profile.bodyType === bt
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {bt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Height */}
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Height
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {HEIGHT_RANGES.map((h) => (
                        <button
                          key={h.value}
                          type="button"
                          onClick={() => setProfile((prev) => ({ ...prev, heightRange: h.value as UserProfile['heightRange'] }))}
                          className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                            profile.heightRange === h.value
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Skin Tone */}
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Skin Tone
                    </label>
                    <div className="flex flex-wrap gap-3">
                      {SKIN_TONES.map((tone) => (
                        <button
                          key={tone.id}
                          type="button"
                          title={tone.label}
                          onClick={() => setProfile((prev) => ({ ...prev, skinTone: tone.id }))}
                          className="flex flex-col items-center gap-1"
                        >
                          <span
                            className={`block h-10 w-10 rounded-full border-2 transition-all ${
                              profile.skinTone === tone.id
                                ? 'scale-110 border-slate-900'
                                : 'border-transparent hover:border-slate-300'
                            }`}
                            style={{ backgroundColor: tone.hex }}
                          />
                          <span className={`text-[10px] ${profile.skinTone === tone.id ? 'text-slate-900' : 'text-slate-400'}`}>
                            {tone.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Style Vibes */}
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      Style Vibes
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {STYLE_VIBES.map((vibe) => (
                        <button
                          key={vibe}
                          type="button"
                          onClick={() => toggleVibe(vibe)}
                          className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                            profile.styleVibes.includes(vibe)
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {vibe}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Bottom Navigation ── */}
        <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2 border-t border-slate-100 bg-white px-6 py-3">
          <div className="flex justify-around">
            {([
              { id: 'today',   label: 'Today',   icon: '🏠' },
              { id: 'closet',  label: 'Closet',  icon: '👕' },
              { id: 'profile', label: 'Profile', icon: '👤' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center gap-0.5 px-4"
              >
                <span className={`mb-0.5 h-1 w-1 rounded-full transition-all ${activeTab === tab.id ? 'bg-slate-900' : 'bg-transparent'}`} />
                <span className="text-xl">{tab.icon}</span>
                <span className={`text-[10px] font-medium transition-colors ${activeTab === tab.id ? 'text-slate-900' : 'text-slate-400'}`}>
                  {tab.label}
                </span>
              </button>
            ))}
          </div>
        </nav>

      </div>
    </div>
  )
}

export default App
