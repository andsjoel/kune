import { EmptyState } from '@/components/feedback/States'
import { formatDate } from '@/lib/format'
import type { HouseholdEvent } from '@/types/domain'

export function EventList({ events }: { events: HouseholdEvent[] }) {
  if (!events.length)
    return (
      <EmptyState
        title="Agenda livre"
        description="Os próximos encontros da casa vão aparecer aqui."
      />
    )
  return (
    <ul className="divided-list">
      {events.map((event) => {
        const start = new Date(event.startsAt)
        return (
          <li className="event-row" key={event.id}>
            <time
              className="event-date"
              dateTime={event.startsAt}
              data-tone="purple"
            >
              <strong>{formatDate(start, 'dd')}</strong>
              <span>{formatDate(start, 'MMM').replace('.', '')}</span>
            </time>
            <div className="grow">
              <p className="card-title">{event.title}</p>
              <p className="muted text-xs">
                {event.location} · {formatDate(start, 'HH:mm')}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
