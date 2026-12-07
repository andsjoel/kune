import { useId, useState } from 'react'
import {
  ChevronRight,
  Check,
  DollarSign,
  Pencil,
  Plus,
  ReceiptText,
} from 'lucide-react'
import { Tabs } from 'radix-ui'
import { PageHeader } from '@/components/common/PageHeader'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { useSetup } from '@/features/onboarding/use-setup'
import { formatMoney } from '@/lib/format'
import { currentHouseDate } from '@/features/routines/use-scale'
import { BillEditor } from './BillEditor'
import { divideBill, divisionSummary } from './bill-division'
import { billFrequencies, billWeekdays, type Bill } from './bill-schema'
import { DemoFinancesPage } from './DemoFinancesPage'
import { useBills } from './use-bills'
import { billOccurrencesInMonth } from './bill-month'

export function FinancesPage() {
  const { query: setup } = useSetup()
  if (setup.isPending) return <LoadingState />
  if (setup.isError) return <ErrorState onRetry={setup.refetch} />
  return setup.data.demo ? <DemoFinancesPage /> : <HouseFinances />
}

function billSchedule({ frequency, dueDate }: Bill) {
  const label = billFrequencies[frequency]
  if (!dueDate) return label
  if ('date' in dueDate)
    return `${label} · ${dueDate.date.split('-').reverse().join('/')}`
  if ('weekday' in dueDate) return `${label} · ${billWeekdays[dueDate.weekday]}`
  if (frequency === 'monthly' || !('month' in dueDate))
    return `${label} · Dia ${dueDate.day}`
  return `${label} · ${String(dueDate.day).padStart(2, '0')}/${String(dueDate.month).padStart(2, '0')}`
}

function MonthlyTotal({
  title,
  month,
  cents,
}: {
  title: string
  month: string
  cents: number
}) {
  const heading = useId()
  return (
    <section className="card finance-control-summary" aria-labelledby={heading}>
      <h2 id={heading}>
        {title} <span className="font-normal">· {month}</span>
      </h2>
      <p className="finance-month-total">{formatMoney(cents)}</p>
    </section>
  )
}

function HouseFinances() {
  const [selectedId, setSelectedId] = useState<string>()
  const [tab, setTab] = useState('general')
  const [month, setMonth] = useState(
    () => currentHouseDate().slice(0, 7) + '-01',
  )
  const { query: directory, user } = useHouseDirectory()
  const { query, save, payment } = useBills(month)
  const monthLabel = month.slice(0, 7).split('-').reverse().join('/')
  const data = directory.data
  const bills = query.data ?? []
  const myGroupIds = new Set(
    data?.groups
      .filter((group) =>
        group.members.some((memberId) => memberId === user?.uid),
      )
      .map(({ id }) => id),
  )
  const myBills = bills.flatMap((bill) => {
    const occurrences = billOccurrencesInMonth(bill, month)
    if (!occurrences) return []
    const shares = divideBill(bill).filter(({ targetId }) =>
      bill.division === 'groups'
        ? myGroupIds.has(targetId)
        : targetId === user?.uid,
    )
    return shares.length
      ? [
          {
            bill,
            shares,
            occurrences,
            paid: shares.every(({ targetId }) =>
              bill.paidTargets.includes(targetId),
            ),
            cents:
              shares.reduce((sum, share) => sum + share.cents, 0) * occurrences,
          },
        ]
      : []
  })
  const total = myBills.reduce((sum, item) => sum + item.cents, 0)
  const houseTotal = bills.reduce(
    (sum, bill) => sum + bill.cents * billOccurrencesInMonth(bill, month),
    0,
  )
  const memberName = (id: string) =>
    data?.members.find((member) => member.id === id)?.name ?? 'Morador removido'
  const groupName = (id: string) =>
    data?.groups.find((group) => group.id === id)?.name ?? 'Núcleo removido'

  return (
    <>
      <PageHeader title="Finanças" />
      {user && (
        <label className="finance-month">
          Mês de referência
          <input
            type="month"
            value={month.slice(0, 7)}
            onChange={(event) => {
              if (/^\d{4}-\d{2}$/.test(event.target.value))
                setMonth(event.target.value + '-01')
            }}
          />
        </label>
      )}
      {!user ? (
        <p className="muted">
          Entre na sua conta para acessar as finanças da casa.
        </p>
      ) : query.isPending || directory.isPending ? (
        <LoadingState />
      ) : query.isError || directory.isError ? (
        <ErrorState
          onRetry={() => {
            if (query.isError) void query.refetch()
            if (directory.isError) void directory.refetch()
          }}
        />
      ) : (
        data && (
          <Tabs.Root value={tab} onValueChange={setTab}>
            <Tabs.List
              className="setup-segments finance-tabs"
              aria-label="Finanças"
            >
              <Tabs.Trigger value="general">Visão geral</Tabs.Trigger>
              <Tabs.Trigger value="mine">Meu controle</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="general" className="finance-panel">
              {data.admin ? (
                <BillEditor
                  directory={data}
                  onSave={save.mutateAsync}
                  trigger={
                    <Button className="w-full">
                      <Plus size={19} /> Nova conta
                    </Button>
                  }
                />
              ) : (
                <Button className="w-full" disabled>
                  <Plus size={19} /> Nova conta
                </Button>
              )}
              {bills.length ? (
                <>
                  <MonthlyTotal
                    title="Total mensal da casa"
                    month={monthLabel}
                    cents={houseTotal}
                  />
                  <ul className="card finance-list">
                    {bills.map(({ paidTargets, ...bill }) => {
                      const shares = divideBill(bill)
                      const occurrences = billOccurrencesInMonth(bill, month)
                      return (
                        <li key={bill.id}>
                          <Dialog
                            title={bill.name}
                            subtitle={billSchedule(bill)}
                            open={selectedId === bill.id}
                            onOpenChange={(open) =>
                              setSelectedId(open ? bill.id : undefined)
                            }
                            trigger={
                              <button type="button" className="finance-row">
                                <span className="finance-row-icon">
                                  <ReceiptText size={18} aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <strong className="block wrap-anywhere">
                                    {bill.name}
                                  </strong>
                                  <small className="muted block">
                                    {billSchedule(bill)}
                                  </small>
                                </span>
                                <strong className="shrink-0 text-sm">
                                  {formatMoney(bill.cents)}
                                </strong>
                                <ChevronRight size={16} aria-hidden="true" />
                              </button>
                            }
                          >
                            <div className="mt-5">
                              <div className="bill-line flex-wrap">
                                <strong className="text-lg">
                                  {formatMoney(bill.cents)}
                                </strong>
                                <span className="muted text-sm">
                                  {divisionSummary(shares)}
                                </span>
                              </div>
                              {occurrences > 0 && (
                                <p className="muted mt-2 text-sm">
                                  Pagamentos de {monthLabel}
                                  {occurrences > 1
                                    ? ` · ${occurrences} cobranças`
                                    : ''}
                                </p>
                              )}
                              <ul className="finance-payment-list mt-2">
                                {shares.map(({ targetId, cents }) => {
                                  const name =
                                    bill.division === 'groups'
                                      ? groupName(targetId)
                                      : memberName(targetId)
                                  const paid = paidTargets.includes(targetId)
                                  const canMark = occurrences > 0 && data.admin
                                  const Row = canMark ? 'label' : 'div'
                                  return (
                                    <li key={targetId}>
                                      <Row
                                        className="finance-payment-row"
                                        data-paid={paid}
                                      >
                                        {canMark && (
                                          <input
                                            className="sr-only"
                                            type="checkbox"
                                            checked={paid}
                                            disabled={payment.isPending}
                                            aria-label={`Pagamento de ${name} em ${monthLabel}`}
                                            onChange={(event) =>
                                              payment.mutate({
                                                billId: bill.id,
                                                targetId,
                                                paid: event.target.checked,
                                              })
                                            }
                                          />
                                        )}
                                        {occurrences > 0 && (
                                          <span
                                            className="finance-payment-icon"
                                            aria-hidden="true"
                                          >
                                            <DollarSign size={15} />
                                          </span>
                                        )}
                                        {paid && !canMark && (
                                          <span className="sr-only">Pago</span>
                                        )}
                                        <span className="min-w-0 flex-1 wrap-anywhere">
                                          {name}
                                        </span>
                                        <strong className="shrink-0">
                                          {formatMoney(
                                            cents * (occurrences || 1),
                                          )}
                                        </strong>
                                      </Row>
                                    </li>
                                  )
                                })}
                              </ul>
                              {payment.isError && (
                                <p className="text-error" role="alert">
                                  {payment.error.message}
                                </p>
                              )}
                              {data.admin && (
                                <div className="form-actions">
                                  <BillEditor
                                    bill={bill}
                                    directory={data}
                                    onSave={save.mutateAsync}
                                    trigger={
                                      <Button variant="outline">
                                        <Pencil size={16} /> Editar conta
                                      </Button>
                                    }
                                  />
                                </div>
                              )}
                            </div>
                          </Dialog>
                        </li>
                      )
                    })}
                  </ul>
                </>
              ) : (
                <EmptyState
                  title="Nenhuma conta cadastrada"
                  description={
                    data.admin
                      ? 'Adicione uma conta para dividir entre moradores ou núcleos.'
                      : ''
                  }
                />
              )}
            </Tabs.Content>
            <Tabs.Content value="mine" className="finance-panel">
              {myBills.length ? (
                <>
                  <MonthlyTotal
                    title="Total mensal"
                    month={monthLabel}
                    cents={total}
                  />
                  <section
                    className="finance-control-accounts"
                    aria-labelledby="finance-accounts-heading"
                  >
                    <h2 id="finance-accounts-heading" className="section-title">
                      Minhas contas
                    </h2>
                    <ul className="card finance-list">
                      {myBills.map(
                        ({ bill, shares, cents, occurrences, paid }) => (
                          <li className="finance-control-row" key={bill.id}>
                            <div className="min-w-0 wrap-anywhere">
                              <h3 className="font-bold">{bill.name}</h3>
                              <p className="muted text-sm">
                                {billSchedule(bill)}
                                {occurrences > 1 &&
                                  ` · ${occurrences} cobranças`}
                                {bill.division === 'groups' && (
                                  <span className="block">
                                    Cota compartilhada:{' '}
                                    {shares
                                      .map(({ targetId }) =>
                                        groupName(targetId),
                                      )
                                      .join(', ')}
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="finance-control-status">
                              <strong>{formatMoney(cents)}</strong>
                              <span
                                className="badge"
                                data-tone={paid ? 'green' : 'neutral'}
                              >
                                {paid && <Check size={13} aria-hidden="true" />}
                                {paid ? 'Pago' : 'Pendente'}
                              </span>
                            </div>
                          </li>
                        ),
                      )}
                    </ul>
                  </section>
                </>
              ) : (
                <EmptyState
                  title="Nenhuma conta para você neste mês"
                  description=""
                />
              )}
            </Tabs.Content>
          </Tabs.Root>
        )
      )}
    </>
  )
}
