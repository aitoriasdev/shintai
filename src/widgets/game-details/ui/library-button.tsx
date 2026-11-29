import type { GameSummary } from '@contracts/game'
import { BookmarkMinus, BookmarkPlus } from 'lucide-react'
import { useState } from 'react'
import { useLibraryEntry, useRemoveEntry, useUpsertEntry } from '@/entities/library/api/library-queries'
import { useI18n } from '@/shared/i18n/use-i18n'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { IconButton } from '@/shared/ui/icon-button'

/** Adds a game to the library, or removes it (with its score and flags) after confirmation. */
export function LibraryButton({ game }: { game: GameSummary }) {
  const { t } = useI18n()
  const inLibrary = useLibraryEntry(game.id) !== undefined
  const upsert = useUpsertEntry()
  const remove = useRemoveEntry()
  const [confirming, setConfirming] = useState(false)

  // One button for both states: after a removal, focus returns to it (now "Add to library") instead of being lost.
  return (
    <>
      <IconButton
        label={inLibrary ? t.details.removeFromLibrary : t.details.addToLibrary}
        tone={inLibrary ? 'neutral' : 'accent'}
        showLabel
        onClick={() => (inLibrary ? setConfirming(true) : upsert.mutate({ game, patch: {} }))}
        icon={inLibrary ? <BookmarkMinus className="size-4" aria-hidden="true" /> : <BookmarkPlus className="size-4" aria-hidden="true" />}
      />
      <ConfirmDialog
        open={confirming}
        title={t.details.confirmRemove.title(game.title)}
        description={t.details.confirmRemove.description}
        confirmLabel={t.details.confirmRemove.action}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          remove.mutate(game.id)
        }}
      />
    </>
  )
}
