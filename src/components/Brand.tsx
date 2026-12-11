import { href } from '../lib/router.tsx'
import { cx } from './ui.tsx'

// Wordmark only: Latin and Nastaliq set side by side. No drawn mark (direction G is type-only).
export function Mark({ size = 34, onDark }: { size?: number; onDark?: boolean }) {
  return (
    <span aria-hidden className={cx('grid shrink-0 place-items-center rounded-[8px] font-bold tracking-[-0.06em]', onDark ? 'bg-canvas text-ink' : 'bg-ink text-canvas')} style={{ width: size, height: size, fontSize: size * 0.56 }}>
      S
    </span>
  )
}

export function Logo({ onDark, to = '/', size = 'md' }: { onDark?: boolean; to?: string; size?: 'md' | 'lg' }) {
  return (
    <a href={href(to)} className="inline-flex items-baseline gap-2 rounded-md" aria-label="Sufra home">
      <span className={cx('font-bold tracking-[-0.045em]', size === 'lg' ? 'text-[1.85rem]' : 'text-[1.5rem]', onDark ? 'text-on-dark' : 'text-ink')}>Sufra</span>
      <span lang="ur" className={cx('font-urdu leading-none', size === 'lg' ? 'text-[1.25rem]' : 'text-[1.05rem]', onDark ? 'text-on-dark-2' : 'text-ink-3')}>
        سفرہ
      </span>
    </a>
  )
}

export function LangToggle({ lang, setLang, onDark }: { lang: 'en' | 'ur'; setLang: (l: 'en' | 'ur') => void; onDark?: boolean }) {
  return (
    <div role="group" aria-label="Language" className={cx('inline-flex rounded-[10px] p-1 text-sm font-semibold', onDark ? 'bg-white/10' : 'bg-sunken')}>
      {(['en', 'ur'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          lang={l}
          className={cx('min-h-9 min-w-11 rounded-[7px] px-3 transition-colors', lang === l ? (onDark ? 'bg-canvas text-ink' : 'bg-surface text-ink shadow-sm') : onDark ? 'text-on-dark-2' : 'text-ink-2')}
        >
          {l === 'en' ? 'EN' : 'اردو'}
        </button>
      ))}
    </div>
  )
}
