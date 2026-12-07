import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatMoney(cents: number) {
  return currency.format(cents / 100)
}

export function formatDate(date: Date, pattern = "EEEE, d 'de' MMMM") {
  return format(date, pattern, { locale: ptBR })
}

export function greeting(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}
