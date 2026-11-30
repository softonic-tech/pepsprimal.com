import { useSettings } from '../context/SettingsContext'
import { normalizeBogoPromo, normalizeSalePromo } from '../lib/settings'
import { useReveal } from '../hooks/useReveal'

export default function BogoSale() {
  const { promo } = useSettings()
  const bogo = normalizeBogoPromo(promo)
  const sale = normalizeSalePromo(promo)
  const layoutRef = useReveal()

  if (!bogo.enabled) return null

  return (
    <section
      className="bogo-sale-sec"
      id="bogo-sale"
      aria-labelledby="bogo-sale-heading"
    >
      <div className="bogo-sale-plane" aria-hidden="true" />
      <div className="wrap bogo-sale-layout rv" ref={layoutRef}>
        {bogo.image ? (
          <div className="bogo-sale-visual">
            <img
              src={bogo.image}
              alt={`${bogo.label} — End of Year Sale`}
              width={1200}
              height={1200}
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : (
          <div className="bogo-sale-mark" aria-hidden="true">
            <span className="bogo-sale-mark-kicker">End of Year</span>
            <span className="bogo-sale-mark-title">Buy 1</span>
            <span className="bogo-sale-mark-get">Get 1 Free</span>
          </div>
        )}
        <div className="bogo-sale-copy">
          <p className="eyebrow">Limited time</p>
          <h2 id="bogo-sale-heading" className="bogo-sale-title">
            Buy 1 Get 1 <span className="gold">Free</span>
          </h2>
          <p className="bogo-sale-lead">
            Mix and match — for every 2 vials, the cheapest is free. Use code{' '}
            <strong className="bogo-sale-code">{bogo.code}</strong> at checkout
            (once per customer).
          </p>
          <div className="bogo-sale-actions">
            <a className="btn-primary" href="#shop">
              Shop Buy 1 Get 1 Free
            </a>
          </div>
          <p className="bogo-sale-foot">
            {sale.enabled
              ? `Choose either ${bogo.code} or ${sale.code} (${sale.percent}% off) — they can’t be stacked.`
              : 'One-time use per email. Not a TikTok reward — no approval needed.'}
          </p>
        </div>
      </div>
    </section>
  )
}
