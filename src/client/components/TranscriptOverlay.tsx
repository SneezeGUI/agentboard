import { useEffect } from 'react'
import SessionPreviewContent from './SessionPreviewContent'
import type { AgentSession, Session } from '@shared/types'

interface TranscriptOverlayProps {
  session: Session
  onClose: () => void
}

/**
 * Full-surface conversation transcript for TUI sessions whose real history
 * never enters tmux scrollback. Claude Code (Ink) redraws the viewport in
 * place, so the pane keeps only redraw fragments — no tmux mechanism (copy
 * mode included) can show the conversation. This overlay reads the wire
 * transcript (the same JSONL the row previews use) with backward pagination;
 * the wire path is fetch-cached, so repeated opens are cheap.
 *
 * Opened by the first wheel-up/swipe-up on claude-type sessions (see
 * useTerminal's transcriptWheelMode); closed by the button or Escape. It
 * covers the terminal surface entirely, so its native scroll wins every
 * wheel and touch while open.
 */
export default function TranscriptOverlay({ session, onClose }: TranscriptOverlayProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // SessionPreviewContent only reads sessionId for fetching and the display
  // fields for its header; the DB row (via the preview API) owns the log path.
  const transcriptSession: AgentSession = {
    sessionId: session.agentSessionId ?? '',
    logFilePath: '',
    projectPath: session.projectPath ?? '',
    agentType: session.agentType ?? 'claude',
    displayName: session.name,
    createdAt: session.createdAt,
    lastActivityAt: session.lastActivity,
    isActive: true,
  }

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col bg-surface"
      data-testid="transcript-overlay"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">History — {session.name}</div>
          <div className="text-[10px] text-secondary">
            Full conversation transcript · load earlier for deep history
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-primary hover:bg-surface-raised active:scale-95"
          title="Back to the live terminal (Esc)"
          aria-label="Close transcript and return to live terminal"
        >
          Live
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <SessionPreviewContent session={transcriptSession} />
      </div>
    </div>
  )
}
