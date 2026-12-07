import { Link, useLocation } from 'react-router'
import { useState } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import {
  SetupEditor,
  field,
  runSetupAction,
} from '@/components/common/SetupEditor'
import { HouseGate } from '@/features/households/HouseGate'
import type { HouseholdSetup } from '@/features/households/household-schema'
import {
  currentMember,
  decideRequest,
  requireAdmin,
} from '@/features/households/household-service'
import { text } from '@/features/profile/profile-schema'

export const requestLabels = {
  pending: 'Pendente',
  approved: 'Aprovada',
  rejected: 'Recusada',
  cancelled: 'Cancelada',
}
export function occupantNames(
  house: HouseholdSetup,
  kind: string,
  ids: string[],
) {
  const list = kind === 'family' ? house.families : house.members
  return ids
    .map(
      (id) =>
        list.find((item) => item.id === id)?.name ?? 'Ocupante indisponível',
    )
    .join(', ')
}
export function OccupancyPage() {
  const requests = useLocation().pathname.endsWith('/requests')
  const [closingId, setClosingId] = useState('')
  return (
    <HouseGate
      title={requests ? 'Solicitações de ocupação' : 'Ocupação dos ambientes'}
      description="Acompanhe atribuições, decisões e histórico. As ações administrativas são demonstrativas."
    >
      {({ house, update }) => {
        const member = currentMember(house)
        const admin = ['admin', 'owner'].includes(member.role)
        const visible = house.requests.filter(
          (r) => admin || r.requesterId === member.id,
        )
        return (
          <>
            <div className="setup-links mb-4">
              <Button asChild variant="outline">
                <Link
                  to={
                    requests ? '/house/occupancy' : '/house/occupancy/requests'
                  }
                >
                  {requests ? 'Histórico de ocupações' : 'Ver solicitações'}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/house/areas">Ver ambientes</Link>
              </Button>
            </div>
            {requests ? (
              <section className="card">
                {!visible.length && (
                  <p className="muted">Nenhuma solicitação registrada.</p>
                )}
                <ul className="divided-list">
                  {visible.map((item) => (
                    <li key={item.id} className="flex-wrap">
                      <div>
                        <strong>
                          {house.areas.find(({ id }) => id === item.areaId)
                            ?.name ?? 'Ambiente indisponível'}
                        </strong>
                        <p className="muted text-sm">
                          {requestLabels[item.status]} ·{' '}
                          {occupantNames(house, item.kind, item.targets)} ·
                          Solicitante:{' '}
                          {
                            house.members.find(
                              ({ id }) => id === item.requesterId,
                            )?.name
                          }
                        </p>
                        {item.start && (
                          <p className="muted text-xs">
                            Início previsto: {item.start}
                          </p>
                        )}
                        {item.note && <p>{item.note}</p>}
                        {item.decisionNote && <p>{item.decisionNote}</p>}
                        {item.decidedAt && (
                          <p className="muted text-xs">
                            Decidida por{' '}
                            {
                              house.members.find(
                                ({ id }) => id === item.decidedBy,
                              )?.name
                            }{' '}
                            ·{' '}
                            {new Date(item.decidedAt).toLocaleDateString(
                              'pt-BR',
                            )}
                          </p>
                        )}
                      </div>
                      {item.status === 'pending' && (
                        <div className="flex flex-wrap gap-2">
                          {admin &&
                            (['approved', 'rejected'] as const).map(
                              (action) => (
                                <SetupEditor
                                  key={action}
                                  title={
                                    action === 'approved'
                                      ? 'Aprovar'
                                      : 'Recusar'
                                  }
                                  schema={z.object({ note: text })}
                                  defaults={{ note: '' }}
                                  fields={[
                                    field(
                                      'note',
                                      'Observação da decisão',
                                      'textarea',
                                    ),
                                  ]}
                                  onSave={({ note }) =>
                                    update((next) =>
                                      decideRequest(
                                        next,
                                        item.id,
                                        action,
                                        note,
                                      ),
                                    )
                                  }
                                />
                              ),
                            )}
                          {item.requesterId === member.id && (
                            <Button
                              variant="ghost"
                              onClick={() =>
                                void runSetupAction(() =>
                                  update((next) =>
                                    decideRequest(next, item.id, 'cancelled'),
                                  ),
                                )
                              }
                            >
                              Cancelar solicitação
                            </Button>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <section className="card">
                {!house.occupancies.length && (
                  <p className="muted">Nenhuma ocupação registrada.</p>
                )}
                <ul className="divided-list">
                  {house.occupancies.map((item) => {
                    const today = new Intl.DateTimeFormat('sv-SE', {
                      timeZone: house.timezone,
                      dateStyle: 'short',
                    }).format(new Date())
                    const status =
                      item.endedAt || (item.end && item.end < today)
                        ? 'Encerrada'
                        : item.start > today
                          ? 'Agendada'
                          : 'Ativa'
                    return (
                      <li key={item.id} className="flex-wrap">
                        <div>
                          <strong>
                            {house.areas.find(({ id }) => id === item.areaId)
                              ?.name ?? 'Ambiente'}
                          </strong>
                          <p className="muted text-sm">
                            {status} ·{' '}
                            {occupantNames(house, item.kind, item.targets)} ·{' '}
                            {item.start}
                            {item.end && ' a ' + item.end}
                          </p>
                        </div>
                        {admin && status !== 'Encerrada' && (
                          <Dialog
                            title="Encerrar ocupação?"
                            description="A ocupação será marcada como encerrada."
                            trigger={
                              <Button variant="outline">Encerrar</Button>
                            }
                            open={closingId === item.id}
                            onOpenChange={(open) =>
                              setClosingId(open ? item.id : '')
                            }
                          >
                            <div className="form-actions">
                              <Button
                                variant="outline"
                                onClick={() => setClosingId('')}
                              >
                                Cancelar
                              </Button>
                              <Button
                                onClick={async () => {
                                  setClosingId('')
                                  await runSetupAction(() =>
                                    update((next) => {
                                      requireAdmin(next)
                                      const occupancy = next.occupancies.find(
                                        ({ id }) => id === item.id,
                                      )
                                      if (occupancy && !occupancy.endedAt)
                                        occupancy.endedAt =
                                          new Date().toISOString()
                                    }),
                                  )
                                }}
                              >
                                Encerrar
                              </Button>
                            </div>
                          </Dialog>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </>
        )
      }}
    </HouseGate>
  )
}
