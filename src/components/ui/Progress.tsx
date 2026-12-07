import { Progress as Primitive } from 'radix-ui'

export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <Primitive.Root className="progress" value={value} aria-label={label}>
      <Primitive.Indicator
        className="progress-indicator"
        style={{ width: value + '%' }}
      />
    </Primitive.Root>
  )
}
