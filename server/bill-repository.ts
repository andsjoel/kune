import type { Firestore } from '@google-cloud/firestore'
import { HOUSE } from '../src/config/house.ts'
import {
  billRecord,
  type BillDraft,
} from '../src/features/finances/bill-schema.ts'
import { AccessError } from './access-error.ts'
import { divideBill } from '../src/features/finances/bill-division.ts'
import { billOccurrencesInMonth } from '../src/features/finances/bill-month.ts'

export function billRepository(db: Firestore) {
  const bills = db.collection('houses').doc(HOUSE.id).collection('bills')
  const residents = db.collection('houseMembers')
  const groups = db.collection('houseGroups')
  return {
    async list(month: string) {
      const snapshot = await bills.get()
      if (snapshot.empty) return []
      const payments = await db.getAll(
        ...snapshot.docs.map((doc) =>
          doc.ref.collection('payments').doc(month),
        ),
      )
      return snapshot.docs
        .map((doc, index) => {
          const bill = billRecord.parse({ ...doc.data(), id: doc.id })
          const occurrences = billOccurrencesInMonth(bill, month)
          const paid = payments[index].data()
          const paidTargets = occurrences
            ? divideBill(bill)
                .filter(
                  ({ targetId, cents }) =>
                    paid?.[`${bill.division}:${targetId}`] ===
                    cents * occurrences,
                )
                .map(({ targetId }) => targetId)
            : []
          return { ...bill, paidTargets }
        })
        .sort(
          (a, b) =>
            a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id),
        )
    },
    async setPayment(
      billId: string,
      targetId: string,
      month: string,
      paid: boolean,
    ) {
      const ref = bills.doc(billId)
      const period = ref.collection('payments').doc(month)
      await db.runTransaction(async (tx) => {
        const [snapshot, previous] = await Promise.all([
          tx.get(ref),
          tx.get(period),
        ])
        if (!snapshot.exists)
          throw new AccessError(404, 'Conta não encontrada.')
        const bill = billRecord.parse({ ...snapshot.data(), id: billId })
        const share = divideBill(bill).find(
          (item) => item.targetId === targetId,
        )
        const occurrences = billOccurrencesInMonth(bill, month)
        if (!share || !occurrences)
          throw new AccessError(
            400,
            'Essa cota não tem cobrança no mês selecionado.',
          )
        const key = `${bill.division}:${targetId}`
        const status = previous.data() ?? {}
        if (paid) status[key] = share.cents * occurrences
        else delete status[key]
        tx.set(period, status)
      })
    },
    async save(id: string | undefined, data: BillDraft) {
      const ref = id ? bills.doc(id) : bills.doc()
      await db.runTransaction(async (tx) => {
        const targets = data.division === 'groups' ? groups : residents
        const [existing, selected] = await Promise.all([
          tx.get(ref),
          tx.getAll(
            ...data.shares.map(({ targetId }) => targets.doc(targetId)),
          ),
        ])
        if (id && !existing.exists)
          throw new AccessError(404, 'Conta não encontrada.')
        if (selected.some((target) => !target.exists))
          throw new AccessError(
            400,
            data.division === 'groups'
              ? 'Selecione apenas núcleos da casa.'
              : 'Selecione apenas moradores da casa.',
          )
        tx.set(ref, data)
      })
    },
  }
}
