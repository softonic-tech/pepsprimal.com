import { useEffect, useMemo, useState } from 'react'
import { ANNOUNCE_MSGS } from '../data/products'
import { useSettings } from '../context/SettingsContext'
import { normalizeBogoPromo, normalizeSalePromo } from '../lib/settings'

export default function AnnounceBar({ visible, onClose }) {
  const { promo } = useSettings()
  const sale = normalizeSalePromo(promo)
  const bogo = normalizeBogoPromo(promo)
  const messages = useMemo(() => {
    const base = [...ANNOUNCE_MSGS]
    if (bogo.enabled) {
      base.unshift(
        `Buy 1 Get 1 Free with code ${bogo.code} · pick one offer, can’t stack with ${sale.code}`,
      )
    }
    if (sale.enabled) {
      base.unshift(
        `Black Friday: ${sale.percent}% storewide with code ${sale.code} · or ${bogo.enabled ? bogo.code + ' BOGO' : 'welcome code'} — pick one`,
      )
    }
    return base
  }, [
    bogo.code,
    bogo.enabled,
    sale.code,
    sale.enabled,
    sale.percent,
  ])
  const [idx, setIdx] = useState(0)
  const [fade, setFade] = useState(false)

  useEffect(() => {
    setIdx(0)
  }, [messages.length])

  useEffect(() => {
    if (!visible || messages.length < 2) return
    const id = setInterval(() => {
      setFade(true)
      setTimeout(() => {
        setIdx((i) => (i + 1) % messages.length)
        setFade(false)
      }, 400)
    }, 5000)
    return () => clearInterval(id)
  }, [visible, messages.length])

  return (
    <div className={`announce${visible ? '' : ' hidden'}${sale.enabled || bogo.enabled ? ' announce-sale' : ''}`} id="announceBar">
      <span className="announce-glyph" aria-hidden="true">
        🦍
      </span>
      <span className={`announce-msg${fade ? ' fade' : ''}`} id="announceMsg">
        {messages[idx % messages.length]}
      </span>
      <button
        className="announce-close"
        id="announceClose"
        aria-label="Dismiss announcement"
        onClick={onClose}
        type="button"
      >
        ✕
      </button>
    </div>
  )
}
