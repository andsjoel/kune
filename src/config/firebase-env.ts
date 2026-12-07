import { z } from 'zod'

const firebaseOptions = z.object({
  apiKey: z.string().min(1),
  authDomain: z.hostname(),
  projectId: z.string().regex(/^[a-z][a-z0-9-]+[a-z0-9]$/),
  storageBucket: z.hostname(),
  messagingSenderId: z.string().regex(/^\d+$/),
  appId: z.string().regex(/^1:\d+:web:[a-f0-9]+$/),
})

export function parseFirebaseEnv(env: Record<string, unknown>) {
  const fields = {
    apiKey: 'VITE_FIREBASE_API_KEY',
    authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
    projectId: 'VITE_FIREBASE_PROJECT_ID',
    storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
    messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
    appId: 'VITE_FIREBASE_APP_ID',
  }
  const values = Object.fromEntries(
    Object.entries(fields).map(([field, variable]) => {
      const value = env[variable]
      return [field, typeof value === 'string' ? value.trim() : value]
    }),
  )
  if (
    Object.values(values).every((value) => value === undefined || value === '')
  )
    return null
  const result = firebaseOptions.safeParse(values)
  if (!result.success) {
    const invalid = result.error.issues.map(
      ({ path }) => fields[path[0] as keyof typeof fields],
    )
    throw new Error(
      'Configuração do Firebase incompleta ou inválida: ' + invalid.join(', '),
    )
  }
  return result.data
}
