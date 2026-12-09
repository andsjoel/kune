import { expect, it, vi } from 'vitest'
import { memberService } from '../../server/member-service'
import type { MemberFirebase } from '../../server/member-firebase'
import { avatarInterval } from '@/lib/avatar-reference'

it('allows one upload per resident per seven days and excludes concurrent uploads', async () => {
  const memberPath = 'houseMembers/dome'
  const data = new Map<string, Record<string, unknown>>([
    [
      memberPath,
      { name: 'Dome', phone: '61999999999', avatar: '', status: 'active' },
    ],
  ])
  const collection = (path: string) => ({
    doc: (id: string) => {
      const ref = {
        path: `${path}/${id}`,
        collection: (name: string) => collection(`${path}/${id}/${name}`),
      }
      return ref
    },
  })
  type Ref = { path: string }
  const tx = {
    get: async (ref: Ref) => ({
      id: ref.path.split('/').at(-1),
      ref,
      exists: data.has(ref.path),
      get: (key: string) => data.get(ref.path)?.[key],
      data: () => data.get(ref.path),
    }),
    update: (ref: Ref, value: Record<string, unknown>) =>
      data.set(ref.path, { ...data.get(ref.path), ...value }),
    set: (ref: Ref, value: Record<string, unknown>) =>
      data.set(ref.path, value),
    delete: (ref: Ref) => data.delete(ref.path),
  }
  let queue = Promise.resolve()
  const db = {
    collection,
    runTransaction: <T>(run: (transaction: typeof tx) => Promise<T>) => {
      const result = queue.then(() => run(tx))
      queue = result.then(
        () => undefined,
        () => undefined,
      )
      return result
    },
  }
  const service = memberService({ db } as unknown as MemberFirebase)
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xd9]).toString('base64')
  let finish!: () => void
  const storage = {
    save: vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            finish = resolve
          }),
      )
      .mockResolvedValue(undefined),
    load: vi.fn(),
    remove: vi.fn().mockResolvedValue(undefined),
  }
  const upload = service.uploadAvatar('dome', jpg, storage)
  await expect(
    service.uploadAvatar('dome', jpg, storage),
  ).rejects.toMatchObject({ status: 409 })
  finish()
  await upload
  expect(data.get(memberPath)?.name).toBe('Dome')
  await expect(
    service.uploadAvatar('dome', jpg, storage),
  ).rejects.toMatchObject({ status: 429 })
  expect(storage.save).toHaveBeenCalledTimes(1)
  data.get(memberPath)!.avatarUpdatedAt = Date.now() - avatarInterval
  await service.uploadAvatar('dome', jpg, storage)
  expect(storage.save).toHaveBeenCalledTimes(2)
  expect(storage.remove).toHaveBeenCalledTimes(1)
})
