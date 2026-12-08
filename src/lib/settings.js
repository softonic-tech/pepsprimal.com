export const DEFAULT_SETTINGS = {
  bank: {
    accountName: 'A Akil',
    payId: '0400001235',
  },
  promo: {
    code: 'PRIMAL15',
    percent: 15,
    tiktokCode: 'TIKTOK50',
    tiktokPercent: 50,
    tiktokCodes: [{ label: 'TikTok reward', code: 'TIKTOK50', percent: 50 }],
    saleEnabled: true,
    saleCode: 'EOY30',
    salePercent: 30,
    saleLabel: 'End of Year Christmas sale',
    saleImage: '',
    bogoEnabled: true,
    bogoCode: 'BOGO',
    bogoLabel: 'Buy 1 Get 1 Free',
    bogoImage: '/bogo-sale.jpg',
  },
  shipping: {
    freeThreshold: 150,
  },
  points: {
    perDollar: 2,
  },
  social: {
    instagram: '',
    facebook: '',
    tiktok: '',
    youtube: '',
    x: '',
  },
  contact: {
    email: 'hello@primalpeps.com',
    phone: '+61449979054',
  },
  site: {
    tagline:
      'Precision compounds. Verified quality. Built for serious research.',
    supportNote: 'AU research peptides — lab tested, discrete shipping.',
    storefrontLive: true,
    comingSoonHeadline: 'COMING SOON',
    comingSoonBody:
      'The troop is assembling. Leave your email and we will let you know when Primal Peps goes live.',
  },
}

/** Storewide seasonal sale (not TikTok-gated). One-time use enforced at checkout. */
export function normalizeSalePromo(promo) {
  let code =
    String(promo?.saleCode ?? DEFAULT_SETTINGS.promo.saleCode)
      .trim()
      .toUpperCase() || 'EOY30'
  // Migrate retired seasonal codes → End of Year
  if (code === 'HALLOWEEN30' || code === 'BLACKFRIDAY30') code = 'EOY30'

  const percent = Math.min(
    90,
    Math.max(
      1,
      Number(promo?.salePercent ?? DEFAULT_SETTINGS.promo.salePercent) || 30,
    ),
  )

  let label =
    String(promo?.saleLabel ?? DEFAULT_SETTINGS.promo.saleLabel).trim() ||
    'End of Year Christmas sale'
  if (/halloween|black\s*friday/i.test(label)) {
    label = 'End of Year Christmas sale'
  }

  let image = String(
    promo?.saleImage ?? DEFAULT_SETTINGS.promo.saleImage ?? '',
  ).trim()
  if (/halloween/i.test(image)) image = ''

  const enabled =
    promo?.saleEnabled !== false && Boolean(code) && percent > 0
  return { enabled, code, percent, label, image }
}

/**
 * Storewide Buy 1 Get 1 Free (mix-and-match: cheapest units free).
 * Mutually exclusive with the % sale — one promo slot at checkout.
 */
export function normalizeBogoPromo(promo) {
  let code =
    String(promo?.bogoCode ?? DEFAULT_SETTINGS.promo.bogoCode)
      .trim()
      .toUpperCase() || 'BOGO'
  const saleCode = normalizeSalePromo(promo).code
  if (
    code === saleCode ||
    code === 'HALLOWEEN30' ||
    code === 'BLACKFRIDAY30' ||
    code === 'EOY30'
  ) {
    code = 'BOGO'
  }

  const label =
    String(promo?.bogoLabel ?? DEFAULT_SETTINGS.promo.bogoLabel).trim() ||
    'Buy 1 Get 1 Free'

  const image = String(
    promo?.bogoImage ?? DEFAULT_SETTINGS.promo.bogoImage ?? '',
  ).trim()

  const enabled = promo?.bogoEnabled !== false && Boolean(code)
  return { enabled, code, label, image }
}

/** Normalize TikTok redeem codes (supports legacy single code fields). */
export function normalizeTikTokCodes(promo) {
  const saleCode = normalizeSalePromo(promo).code
  const bogoCode = normalizeBogoPromo(promo).code
  const raw = Array.isArray(promo?.tiktokCodes) ? promo.tiktokCodes : []
  const fromList = raw
    .map((row) => ({
      label: String(row?.label || '').trim(),
      code: String(row?.code || '')
        .trim()
        .toUpperCase(),
      percent: Math.min(90, Math.max(1, Number(row?.percent) || 50)),
    }))
    .filter(
      (row) =>
        row.code &&
        row.code !== saleCode &&
        row.code !== bogoCode &&
        row.code !== 'HALLOWEEN30' &&
        row.code !== 'BLACKFRIDAY30' &&
        row.code !== 'EOY30' &&
        row.code !== 'BOGO',
    )

  if (fromList.length) {
    const seen = new Set()
    return fromList.filter((row) => {
      if (seen.has(row.code)) return false
      seen.add(row.code)
      return true
    })
  }

  const code =
    String(promo?.tiktokCode || 'TIKTOK50')
      .trim()
      .toUpperCase() || 'TIKTOK50'
  if (code === saleCode || code === bogoCode) {
    return [{ label: 'TikTok reward', code: 'TIKTOK50', percent: 50 }]
  }
  const percent = Math.min(
    90,
    Math.max(1, Number(promo?.tiktokPercent) || 50),
  )
  return [{ label: 'TikTok reward', code, percent }]
}

export function mergeSettings(row) {
  if (!row) return structuredClone(DEFAULT_SETTINGS)
  const rowPromo = row.promo || {}
  const promoMerged = {
    ...DEFAULT_SETTINGS.promo,
    ...rowPromo,
    percent: Number(rowPromo.percent ?? DEFAULT_SETTINGS.promo.percent),
    // Prefer DB list when present; otherwise rebuild from legacy fields only
    tiktokCodes: Array.isArray(rowPromo.tiktokCodes)
      ? rowPromo.tiktokCodes
      : undefined,
  }
  const sale = normalizeSalePromo(promoMerged)
  const bogo = normalizeBogoPromo({ ...promoMerged, saleCode: sale.code })
  const promoWithOffers = {
    ...promoMerged,
    saleEnabled: sale.enabled,
    saleCode: sale.code,
    salePercent: sale.percent,
    saleLabel: sale.label,
    saleImage: sale.image,
    bogoEnabled: bogo.enabled,
    bogoCode: bogo.code,
    bogoLabel: bogo.label,
    bogoImage: bogo.image,
  }
  const tiktokCodes = normalizeTikTokCodes(promoWithOffers)
  const primary = tiktokCodes[0]
  return {
    bank: { ...DEFAULT_SETTINGS.bank, ...(row.bank || {}) },
    promo: {
      ...promoWithOffers,
      tiktokCodes,
      tiktokCode: primary.code,
      tiktokPercent: primary.percent,
    },
    shipping: {
      ...DEFAULT_SETTINGS.shipping,
      ...(row.shipping || {}),
      freeThreshold: Number(
        row.shipping?.freeThreshold ?? DEFAULT_SETTINGS.shipping.freeThreshold,
      ),
    },
    points: {
      ...DEFAULT_SETTINGS.points,
      ...(row.points || {}),
      perDollar: Number(
        row.points?.perDollar ?? DEFAULT_SETTINGS.points.perDollar,
      ),
    },
    social: { ...DEFAULT_SETTINGS.social, ...(row.social || {}) },
    contact: { ...DEFAULT_SETTINGS.contact, ...(row.contact || {}) },
    site: {
      ...DEFAULT_SETTINGS.site,
      ...(row.site || {}),
      storefrontLive:
        row.site?.storefrontLive ?? DEFAULT_SETTINGS.site.storefrontLive,
    },
  }
}
