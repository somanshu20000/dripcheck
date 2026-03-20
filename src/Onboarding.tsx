import { useState } from 'react'
import type { BodyType, HeightRange, SkinTone, UserProfile, Vibe } from './types'

interface OnboardingProps {
  isLoading: boolean
  onComplete: (vibe: Vibe, profile: Partial<UserProfile>) => void
}

const VIBES_CONFIG: Array<{ id: Vibe; descriptor: string }> = [
  { id: 'Confident',  descriptor: 'Structured. High contrast. Commands attention.' },
  { id: 'Chill',      descriptor: 'Loose. Muted. Zero effort, looks intentional.' },
  { id: 'Sharp',      descriptor: 'Clean lines. Precise. Nothing out of place.' },
  { id: 'Attractive', descriptor: 'Body-aligned. Skin-tone complement. Draws people in.' },
  { id: 'Effortless', descriptor: "Soft layers. Balanced tones. Like you didn't try." },
]

const SKIN_TONE_SWATCHES: Array<{ id: SkinTone; hex: string }> = [
  { id: 'Fair',   hex: '#FDDBB4' },
  { id: 'Light',  hex: '#EEC99A' },
  { id: 'Medium', hex: '#C68642' },
  { id: 'Olive',  hex: '#A47830' },
  { id: 'Tan',    hex: '#7D4A25' },
  { id: 'Deep',   hex: '#3B1A0A' },
]

const BODY_TYPES: BodyType[] = ['Slim', 'Athletic', 'Average', 'Broad', 'Plus']

const HEIGHT_OPTIONS: Array<{ value: HeightRange; label: string }> = [
  { value: "Under 5'4\"", label: "Under 5'4\"" },
  { value: "5'4\"–5'8\"", label: "5'4\" – 5'8\"" },
  { value: "5'9\"–6'0\"", label: "5'9\" – 6'0\"" },
  { value: "Over 6'0\"",  label: "Over 6'0\"" },
]

export default function Onboarding({ isLoading, onComplete }: OnboardingProps) {
  const [screen, setScreen] = useState<1 | 2>(1)
  const [vibe, setVibe] = useState<Vibe | null>(null)
  const [bodyType, setBodyType] = useState<BodyType | ''>('')
  const [skinTone, setSkinTone] = useState<SkinTone | ''>('')
  const [height, setHeight] = useState<HeightRange | ''>('')

  // Screen 3: Loading — parent drives this via isLoading prop
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
          <p className="text-sm font-medium tracking-tight text-slate-700">
            Building your first outfit...
          </p>
          <p className="text-xs text-slate-400">Analysing your wardrobe and style profile</p>
        </div>
      </div>
    )
  }

  const handleVibeSelect = (v: Vibe) => {
    setVibe(v)
    setScreen(2)
  }

  const handleComplete = () => {
    if (!vibe) return
    onComplete(vibe, {
      bodyType: bodyType || '',
      skinTone: skinTone || '',
      heightRange: height || '',
      styleVibes: [],
    })
  }

  const handleSkip = () => {
    if (!vibe) return
    onComplete(vibe, { styleVibes: [] })
  }

  // ── Screen 1: Vibe selector ────────────────────────────────────────────────
  if (screen === 1) {
    return (
      <div className="flex min-h-screen flex-col bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-slate-500 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
              DripCheck
            </div>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900">
              How do you want to<br />show up today?
            </h1>
          </div>

          <div className="flex flex-col gap-3">
            {VIBES_CONFIG.map(({ id, descriptor }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleVibeSelect(id)}
                className="flex flex-col gap-1 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition-all hover:border-slate-900 hover:shadow-md active:scale-[0.99]"
              >
                <span className="text-base font-semibold text-slate-900">{id}</span>
                <span className="text-sm text-slate-400">{descriptor}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ── Screen 2: Quick profile ────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen flex-col bg-white px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-8">
          <button
            type="button"
            onClick={() => setScreen(1)}
            className="mb-4 text-xs text-slate-400 hover:text-slate-600"
          >
            ← Back
          </button>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Quick profile
          </h2>
          <p className="mt-1 text-sm text-slate-500">3 taps. Helps the AI style you better.</p>
        </div>

        <div className="flex flex-col gap-8">
          {/* Body Type */}
          <div>
            <label className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Body Type
            </label>
            <div className="flex flex-wrap gap-2">
              {BODY_TYPES.map((bt) => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => setBodyType(bt)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                    bodyType === bt
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {bt}
                </button>
              ))}
            </div>
          </div>

          {/* Skin Tone */}
          <div>
            <label className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Skin Tone
            </label>
            <div className="flex gap-3">
              {SKIN_TONE_SWATCHES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  title={tone.id}
                  onClick={() => setSkinTone(tone.id)}
                  className={`h-10 w-10 rounded-full border-2 transition-all ${
                    skinTone === tone.id
                      ? 'scale-110 border-slate-900 shadow-md'
                      : 'border-transparent hover:border-slate-300'
                  }`}
                  style={{ backgroundColor: tone.hex }}
                />
              ))}
            </div>
          </div>

          {/* Height */}
          <div>
            <label className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Height
            </label>
            <div className="flex flex-wrap gap-2">
              {HEIGHT_OPTIONS.map((h) => (
                <button
                  key={h.value}
                  type="button"
                  onClick={() => setHeight(h.value)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                    height === h.value
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleComplete}
            className="w-full rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-medium text-white shadow-lg shadow-slate-900/25 transition hover:bg-black"
          >
            Get my outfit →
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="text-center text-xs text-slate-400 hover:text-slate-600"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  )
}
