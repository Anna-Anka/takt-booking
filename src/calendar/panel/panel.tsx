import { Modal } from '@/ui/modal/modal'
import { Editor } from '@/rooms/editor/editor'
import { Reserve } from '@/bookings/reserve/reserve'
import { Details } from '@/bookings/details/details'
import type { Panel, CalendarProps, useCalendar } from '../use-calendar'

type Props = CalendarProps &
  Pick<
    ReturnType<typeof useCalendar>,
    'date' | 'rooms' | 'bookings' | 'move' | 'beginMove' | 'done'
  > & {
    panel: Panel
    close: () => void
  }

export function CalendarPanel({
  panel,
  close,
  rooms,
  beginMove,
  admin,
  date,
  bookings,
  business,
  move,
  done,
}: Props) {
  const selected = panel?.type === 'reserve' ? rooms.find((r) => r.id === panel.room) : undefined

  return (
    <Modal close={close}>
      {panel.type === 'editor' && (
        <Editor
          room={panel.room}
          close={close}
        />
      )}
      {panel.type === 'details' && (
        <Details
          item={panel.item}
          close={close}
          move={() => beginMove(panel.item)}
        />
      )}
      {panel.type === 'reserve' && selected && (
        <Reserve
          date={date}
          room={selected}
          start={panel.start}
          admin={admin}
          bookings={bookings}
          business={business}
          move={move}
          done={done}
        />
      )}
    </Modal>
  )
}
