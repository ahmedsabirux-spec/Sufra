import { href } from '../lib/router.tsx'
import { cx } from './ui.tsx'

export function Mark({ size = 34, onDark }: { size?: number; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className="shrink-0">
      <rect width="40" height="40" rx="12" fill={onDark ? '#F7F3E8' : '#153B33'} />
      <rect x="6" y="27" width="28" height="4" rx="2" fill="#9A4A22" />
      <circle cx="20" cy="18" r="10" fill={onDark ? '#153B33' : '#F7F3E8'} />
      <circle cx="20" cy="18" r="5.2" fill="#E8A94A" />
    </svg>
  )
}

export function Logo({ onDark, to = '/', size = 'md' }: { onDark?: boolean; to?: string; size?: 'md' | 'lg' }) {
  return (
    <a href={href(to)} className="inline-flex items-center gap-2.5 rounded-xl" aria-label="Sufra home">
      <Mark onDark={onDark} size={size === 'lg' ? 40 : 34} />
      <span className={cx('font-display font-semibold tracking-[-0.03em]', size === 'lg' ? 'text-[1.9rem]' : 'text-[1.6rem]', onDark ? 'text-on-dark' : 'text-evergreen')} style={{ fontVariationSettings: '"SOFT" 100, "opsz" 72' }}>
        Sufra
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
