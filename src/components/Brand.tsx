import { href } from '../lib/router.tsx'
import { cx } from './ui.tsx'

/** The Spread: a sufra cloth seen from above — six places, five set, one open (saffron ring).
 *  Below 26 px it drops to four places so it stays legible. */
export function Mark({ size = 34, onDark }: { size?: number; onDark?: boolean }) {
  const cloth = onDark ? '#FFFFFF' : '#0E5A4A'
  const plate = onDark ? '#0E5A4A' : '#FFFFFF'
  if (size < 26)
    return (
      <svg viewBox="0 0 96 84" width={size} height={(size * 84) / 96} aria-hidden className="shrink-0">
        <rect width="96" height="84" rx="20" fill={cloth} />
        <circle cx="30" cy="28" r="12" fill={plate} />
        <circle cx="66" cy="28" r="12" fill={plate} />
        <circle cx="30" cy="57" r="12" fill={plate} />
        <circle cx="66" cy="57" r="9.5" fill="none" stroke="#F2A516" strokeWidth="5" />
      </svg>
    )
  return (
    <svg viewBox="0 0 96 72" width={size} height={(size * 72) / 96} aria-hidden className="shrink-0">
      <rect width="96" height="72" rx="18" fill={cloth} />
      {[24, 48, 72].map((x) => (
        <circle key={x} cx={x} cy="24" r="9" fill={plate} />
      ))}
      <circle cx="24" cy="48" r="9" fill={plate} />
      <circle cx="48" cy="48" r="9" fill={plate} />
      <circle cx="72" cy="48" r="7.3" fill="none" stroke="#F2A516" strokeWidth="3" />
    </svg>
  )
}

export function Logo({ onDark, to = '/', size = 'md' }: { onDark?: boolean; to?: string; size?: 'md' | 'lg' }) {
  return (
    <a href={href(to)} className="inline-flex items-center gap-2.5 rounded-xl" aria-label="Sufra home">
      <Mark onDark={onDark} size={size === 'lg' ? 46 : 40} />
      <span className={cx('font-display font-bold tracking-[-0.03em] leading-none', size === 'lg' ? 'text-[1.95rem]' : 'text-[1.65rem]', onDark ? 'text-on-dark' : 'text-ink')}>sufra</span>
      <span aria-hidden className={cx('h-6 w-px max-[430px]:hidden', onDark ? 'bg-white/25' : 'bg-line-strong')} />
      <span lang="ur" className={cx('font-[Gulzar] leading-none max-[430px]:hidden', size === 'lg' ? 'text-[2rem] -mt-2' : 'text-[1.7rem] -mt-1.5', onDark ? 'text-amber' : 'text-green')}>
        سفرہ
      </span>
    </a>
  )
}

export function LangToggle({ lang, setLang, onDark }: { lang: 'en' | 'ur'; setLang: (l: 'en' | 'ur') => void; onDark?: boolean }) {
  return (
    <div role="group" aria-label="Language" className={cx('inline-flex rounded-full p-1 text-sm font-semibold', onDark ? 'bg-white/10' : 'bg-sunken')}>
      {(['en', 'ur'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          lang={l}
          className={cx('min-h-9 min-w-11 rounded-full px-3 transition-colors', lang === l ? (onDark ? 'bg-canvas text-evergreen' : 'bg-surface text-evergreen shadow-sm') : onDark ? 'text-on-dark-2' : 'text-ink-2')}
        >
          {l === 'en' ? 'EN' : 'اردو'}
        </button>
      ))}
    </div>
  )
}
