import type { ClosetItem } from './types'

function id(): string {
  return crypto.randomUUID()
}

const now = new Date().toISOString()

export const STOCK_WARDROBE: ClosetItem[] = [
  // ── Tops ──────────────────────────────────────────────────────────────────
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'neutral', label: 'White tee',          isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'neutral', label: 'Black tee',          isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'cool',    label: 'Navy shirt',         isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'neutral', label: 'Grey hoodie',        isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'neutral', label: 'White oxford shirt', isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'warm',    label: 'Olive tee',          isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Top', colorGroup: 'neutral', label: 'Black turtleneck',   isStock: true, createdAt: now },

  // ── Bottoms ───────────────────────────────────────────────────────────────
  { id: id(), imageUrl: '', category: 'Bottom', colorGroup: 'neutral', label: 'Black jeans',    isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Bottom', colorGroup: 'cool',    label: 'Blue jeans',     isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Bottom', colorGroup: 'neutral', label: 'Grey chinos',    isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Bottom', colorGroup: 'cool',    label: 'Navy trousers',  isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Bottom', colorGroup: 'warm',    label: 'Beige chinos',   isStock: true, createdAt: now },

  // ── Outerwear ─────────────────────────────────────────────────────────────
  { id: id(), imageUrl: '', category: 'Outerwear', colorGroup: 'cool',    label: 'Navy blazer',   isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Outerwear', colorGroup: 'neutral', label: 'Black jacket',  isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Outerwear', colorGroup: 'neutral', label: 'Grey overcoat', isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Outerwear', colorGroup: 'cool',    label: 'Denim jacket',  isStock: true, createdAt: now },

  // ── Shoes ─────────────────────────────────────────────────────────────────
  { id: id(), imageUrl: '', category: 'Shoes', colorGroup: 'neutral', label: 'White sneakers',    isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Shoes', colorGroup: 'neutral', label: 'Black sneakers',    isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Shoes', colorGroup: 'warm',    label: 'Brown loafers',     isStock: true, createdAt: now },
  { id: id(), imageUrl: '', category: 'Shoes', colorGroup: 'neutral', label: 'Black dress shoes', isStock: true, createdAt: now },
]
