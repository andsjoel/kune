import { z } from 'zod'
import { HOUSE } from '@/config/house'
import { profileSchema } from '@/features/profile/profile-schema'
import { householdRecord } from '@/features/households/household-schema'

const schema = z.object({
  demo: z.boolean(),
  profile: profileSchema,
  house: householdRecord.nullable(),
})
export type Setup = z.infer<typeof schema>
export type SetupChange = (state: Setup) => void
export const SETUP_KEY = 'kune:setup:v1'
export const LOCAL_USER = 'local-demo-user'
export function emptySetup(): Setup {
  return {
    demo: false,
    profile: {
      userId: LOCAL_USER,
      schedule: [],
      exceptions: [],
      activities: {},
      shareable: '',
      skipped: [],
    },
    house: null,
  }
}

export interface SetupRepository {
  get(): Promise<Setup>
  update(change: SetupChange): Promise<Setup>
}

function read(key: string) {
  const raw = localStorage.getItem(key)
  const state = raw ? schema.parse(JSON.parse(raw)) : emptySetup()
  if (state.house) {
    return state
  }
  if (state.demo) return state
  state.house = {
    ...HOUSE,
    cover: '',
    description: '',
    property: '',
    tenure: '',
    district: '',
    address: '',
    size: '',
    floors: '',
    planned: '',
    started: '',
    status: 'active',
    members: [
      {
        id: LOCAL_USER,
        householdId: HOUSE.id,
        userId: LOCAL_USER,
        name: state.profile.personal?.name || 'Você',
        kind: 'adult',
        role: 'owner',
        familyId: '',
        status: 'active',
        joined: '',
        left: '',
      },
    ],
    families: [],
    areas: [],
    occupancies: [],
    requests: [],
    resources: [],
    agreements: [],
    skipped: [],
  }
  return state
}

export function setupRepositoryFor(uid?: string): SetupRepository {
  const key = uid ? SETUP_KEY + ':' + uid : SETUP_KEY
  return {
    async get() {
      return read(key)
    },
    async update(change) {
      const commit = () => {
        const state = read(key)
        change(state)
        const next = schema.parse(state)
        localStorage.setItem(key, JSON.stringify(next))
        return next
      }
      return navigator.locks ? navigator.locks.request(key, commit) : commit()
    },
  }
}

export const setupRepository = setupRepositoryFor()
