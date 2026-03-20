export type Category = 'Top' | 'Bottom' | 'Outerwear' | 'Shoes'

export type ColorGroup = 'neutral' | 'warm' | 'cool' | 'accent'

export interface ClosetItem {
  id: string
  userId?: string
  imageUrl: string
  category: Category
  colorGroup: ColorGroup
  label?: string
  isStock?: boolean
  createdAt: string
}

export interface Outfit {
  id: string
  top?: ClosetItem
  bottom?: ClosetItem
  outerwear?: ClosetItem
  shoes?: ClosetItem
  score: number
  weatherTag?: 'cold' | 'mild' | 'warm'
  createdAt: string
}

export interface WeatherInfo {
  temperatureC: number
  condition: string
  bucket: 'cold' | 'mild' | 'warm'
}

// ─── User Style Profile ────────────────────────────────────────────────────────

export type BodyType = 'Slim' | 'Athletic' | 'Average' | 'Broad' | 'Plus'

export type HeightRange = "Under 5'4\"" | "5'4\"–5'8\"" | "5'9\"–6'0\"" | "Over 6'0\""

export type SkinTone = 'Fair' | 'Light' | 'Medium' | 'Olive' | 'Tan' | 'Deep'

export type StyleVibe = 'Casual' | 'Streetwear' | 'Smart-Casual' | 'Formal' | 'Minimal' | 'Bold'

export interface UserProfile {
  bodyType: BodyType | ''
  heightRange: HeightRange | ''
  skinTone: SkinTone | ''
  styleVibes: StyleVibe[]
}

// ─── Vibe ──────────────────────────────────────────────────────────────────────

export type Vibe = 'Confident' | 'Chill' | 'Sharp' | 'Attractive' | 'Effortless'

// ─── AI Stylist ────────────────────────────────────────────────────────────────

export interface AiRecommendation {
  combo: string[]
  why: string
  confidence: 'Great Pick' | 'Solid Choice' | 'Try This'
  rating?: 'up' | 'down'
}

export interface DailyCache {
  date: string                        // "YYYY-MM-DD"
  vibe?: Vibe
  recommendations: AiRecommendation[]
  dismissed?: boolean
}
