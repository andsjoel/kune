import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney, greeting } from './format'

describe('formatos do produto', () => {
  it('converte centavos inteiros para reais em pt-BR', () => {
    expect(formatMoney(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56')
    expect(formatMoney(0).replace(/\s/g, ' ')).toBe('R$ 0,00')
  })

  it('formata datas em português e escolhe a saudação pelo horário local', () => {
    expect(formatDate(new Date(2026, 11, 1, 9))).toBe(
      'terça-feira, 1 de dezembro',
    )
    expect(greeting(new Date(2026, 11, 1, 11))).toBe('Bom dia')
    expect(greeting(new Date(2026, 11, 1, 12))).toBe('Boa tarde')
    expect(greeting(new Date(2026, 11, 1, 18))).toBe('Boa noite')
  })
})
