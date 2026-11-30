import { supabase } from './supabase'
import {
  normalizeBogoPromo,
  normalizeSalePromo,
  normalizeTikTokCodes,
} from './settings'

/** Storewide seasonal sale (e.g. Black Friday) — not TikTok-gated. */
export function resolveSalePromo(promo) {
  return normalizeSalePromo(promo)
}

/** Storewide Buy 1 Get 1 Free — mutually exclusive with % sale. */
export function resolveBogoPromo(promo) {
  return normalizeBogoPromo(promo)
}

/**
 * Mix-and-match BOGO: for every 2 units in the cart, the cheapest is free.
 * Uses current line unit prices (after bundle tiers).
 */
export function computeBogoDiscount(cartItems) {
  const units = []
  for (const item of cartItems || []) {
    const unitPrice = Number(item.price) || 0
    const qty = Math.max(0, Math.floor(Number(item.qty) || 0))
    for (let i = 0; i < qty; i += 1) units.push(unitPrice)
  }
  if (units.length < 2) return 0
  units.sort((a, b) => a - b)
  const freeCount = Math.floor(units.length / 2)
  let discount = 0
  for (let i = 0; i < freeCount; i += 1) discount += units[i]
  return discount
}

/** All active TikTok redeem codes from settings. */
export function resolveTikTokPromoCodes(promo) {
  return normalizeTikTokCodes(promo)
}

/** Primary TikTok redeem code (first in list / legacy field). */
export function resolveTikTokPromoCode(promo) {
  return resolveTikTokPromoCodes(promo)[0]?.code || 'TIKTOK50'
}

export function resolveTikTokPromoPercent(promo) {
  return resolveTikTokPromoCodes(promo)[0]?.percent || 50
}

/** Find a TikTok code entry by the code string. */
export function findTikTokPromoCode(promo, code) {
  const trimmed = String(code || '')
    .trim()
    .toUpperCase()
  if (!trimmed) return null
  return resolveTikTokPromoCodes(promo).find((row) => row.code === trimmed) || null
}

/**
 * Fetch an unused approved TikTok entitlement for this customer.
 * @returns {Promise<{ id: string, percent: number, customer_email: string } | null>}
 */
export async function getTikTokRewardEntitlement({ email, userId } = {}) {
  const cleanEmail = String(email || '')
    .trim()
    .toLowerCase()
  if (!cleanEmail && !userId) return null

  const { data, error } = await supabase.rpc('get_tiktok_reward_entitlement', {
    p_email: cleanEmail || null,
    p_user_id: userId || null,
  })

  if (error) {
    console.warn('get_tiktok_reward_entitlement failed', error.message)
    return null
  }

  const row = Array.isArray(data) ? data[0] : data
  if (!row?.id) return null
  return {
    id: row.id,
    percent: Number(row.percent) || 50,
    customer_email: row.customer_email,
  }
}

/** Mark entitlement redeemed after the order is saved. */
export async function redeemTikTokReward(rewardId, email, orderId) {
  const { data, error } = await supabase.rpc('redeem_tiktok_reward', {
    p_reward_id: rewardId,
    p_email: String(email || '')
      .trim()
      .toLowerCase(),
    p_order_id: String(orderId || '').trim(),
  })
  if (error) {
    console.warn('redeem_tiktok_reward failed', error.message)
    return false
  }
  return Boolean(data)
}

/** Local order history: code already used (incl. legacy discounted orders). */
export function ordersShowPromoUsed(orders, code) {
  const normalized = String(code || '')
    .trim()
    .toUpperCase()
  if (!normalized) return false
  return (orders || []).some((o) => {
    const status = String(o.status || '').toLowerCase()
    if (status === 'cancelled') return false
    const pc = String(o.promoCode || '')
      .trim()
      .toUpperCase()
    if (pc && pc === normalized) return true
    // Legacy rows before promo_code existed — any discount counts as used.
    if (!pc && Number(o.discount) > 0) return true
    return false
  })
}

/**
 * Server check via security-definer RPC.
 * @returns {Promise<boolean|null>} true/false, or null if the check could not run
 */
export async function hasUsedPromoCode(code, { email, userId } = {}) {
  const normalized = String(code || '')
    .trim()
    .toUpperCase()
  if (!normalized) return false

  const cleanEmail = String(email || '')
    .trim()
    .toLowerCase()
  if (!cleanEmail && !userId) return false

  const { data, error } = await supabase.rpc('has_used_promo_code', {
    p_code: normalized,
    p_email: cleanEmail || null,
    p_user_id: userId || null,
  })

  if (error) {
    console.warn('has_used_promo_code failed', error.message)
    return null
  }
  return Boolean(data)
}
