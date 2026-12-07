import { createRequire } from 'node:module'
import { join } from 'node:path'
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { Firestore } from '@google-cloud/firestore'
import { GoogleAuth, UserRefreshClient } from 'google-auth-library'
import { z } from 'zod'

const serviceAccount = z.object({
  project_id: z.string(),
  client_email: z.email(),
  private_key: z.string().min(1),
})

export function connectMemberFirebase(env: Record<string, string | undefined>) {
  const projectId = env.KUNE_FIREBASE_PROJECT
  if (!projectId)
    throw new Error('Configure KUNE_FIREBASE_PROJECT no servidor.')
  const path = env.KUNE_FIREBASE_CLI_LIB
  const credentials = env.KUNE_FIREBASE_SERVICE_ACCOUNT_JSON
  const index = Number(env.KUNE_FIREBASE_CLI_ACCOUNT_INDEX ?? '0')
  const appName =
    'kune-members-' +
    projectId +
    '-' +
    (credentials ? 'service-account' : path ? index : 'adc')
  const existing = getApps().find((app) => app.name === appName)
  if (credentials) {
    const key = serviceAccount.parse(JSON.parse(credentials))
    if (key.project_id !== projectId)
      throw new Error('A conta de serviço pertence a outro projeto.')
    const app =
      existing ??
      initializeApp(
        {
          projectId,
          credential: cert({
            projectId,
            clientEmail: key.client_email,
            privateKey: key.private_key,
          }),
        },
        appName,
      )
    return {
      auth: getAuth(app),
      db: new Firestore({
        projectId,
        preferRest: true,
        credentials: {
          client_email: key.client_email,
          private_key: key.private_key,
        },
      }),
    }
  }
  if (!path) {
    const app =
      existing ??
      initializeApp({ projectId, credential: applicationDefault() }, appName)
    return {
      auth: getAuth(app),
      db: new Firestore({ projectId, preferRest: true }),
    }
  }
  const require = createRequire(import.meta.url)
  const api = require(join(path, 'api.js')) as {
    clientId: () => string
    clientSecret: () => string
  }
  const cli = require(join(path, 'auth.js')) as {
    getAllAccounts: () => { tokens: { refresh_token?: string } }[]
  }
  const account = cli.getAllAccounts()[index]
  if (!account?.tokens.refresh_token)
    throw new Error('Sessão da CLI indisponível.')
  const refresh = new UserRefreshClient(
    api.clientId(),
    api.clientSecret(),
    account.tokens.refresh_token,
  )
  const scopes = ['https://www.googleapis.com/auth/cloud-platform']
  const credential = {
    async getAccessToken() {
      const token = await refresh.getAccessToken()
      if (!token.token) throw new Error('Autorização da CLI indisponível.')
      return {
        access_token: token.token,
        expires_in: Math.max(
          1,
          Math.floor(
            ((refresh.credentials.expiry_date ?? Date.now() + 60000) -
              Date.now()) /
              1000,
          ),
        ),
      }
    },
  }
  const app = existing ?? initializeApp({ projectId, credential }, appName)
  const db = new Firestore({
    projectId,
    preferRest: true,
    auth: new GoogleAuth({ authClient: refresh, scopes }),
  })
  return { auth: getAuth(app), db }
}
export type MemberFirebase = ReturnType<typeof connectMemberFirebase>
