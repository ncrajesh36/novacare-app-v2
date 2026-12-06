import { Sparkles } from 'lucide-react'
import InstallBanner from './InstallBanner'

/**
 * Shared phone / PWA chrome. Role-specific content fills children + bottomNav.
 */
export default function AppShell({
  nativeShell,
  sampleData,
  headerHint,
  children,
  bottomNav,
  footer,
}) {
  return (
    <div
      className={
        nativeShell
          ? 'min-h-dvh bg-white flex items-stretch justify-center'
          : 'min-h-screen bg-gray-100 flex items-center justify-center py-8'
      }
    >
      <div
        className={
          nativeShell
            ? 'w-full max-w-lg min-h-dvh bg-white overflow-hidden flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]'
            : 'w-full max-w-sm h-[700px] bg-white rounded-3xl border border-gray-200 shadow-lg overflow-hidden flex flex-col'
        }
      >
        <div className="flex items-center justify-between px-5 pt-3 pb-1 text-xs font-semibold text-gray-900">
          {!nativeShell && <span>9:41</span>}
          <div className="flex items-center gap-1">
            <Sparkles size={12} />
            <span>NovaCare</span>
          </div>
          {nativeShell ? (
            <span className="text-[10px] font-medium text-teal-700">App</span>
          ) : headerHint ? (
            <span className="text-[10px] font-medium text-gray-400">{headerHint}</span>
          ) : (
            <span className="w-8" />
          )}
        </div>

        {sampleData && (
          <p className="px-5 pb-1 text-[10px] text-gray-400">
            Using sample data until Postgres is connected
          </p>
        )}

        <InstallBanner />

        <div className="flex-1 overflow-y-auto animate-fadein">{children}</div>

        {bottomNav}

        {footer}
      </div>
    </div>
  )
}
