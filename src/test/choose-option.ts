import { screen } from '@testing-library/react'
import type userEvent from '@testing-library/user-event'

export async function chooseOption(
  person: ReturnType<typeof userEvent.setup>,
  trigger: HTMLElement,
  choice: string,
) {
  await person.click(trigger)
  const options = await screen.findAllByRole('option')
  const option = options.find(
    (item) => item.dataset.value === choice || item.textContent === choice,
  )
  if (!option) throw Error('Opção indisponível: ' + choice)
  await person.click(option)
}
