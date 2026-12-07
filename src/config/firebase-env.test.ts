import { describe, expect, it } from 'vitest'
import { parseFirebaseEnv } from './firebase-env'

describe('configuração do Firebase', () => {
  it('mantém o modo demonstrativo com a configuração em branco', () => {
    expect(parseFirebaseEnv({ VITE_FIREBASE_API_KEY: '  ' })).toBeNull()
  })

  it('aceita a configuração web completa', () => {
    const config = parseFirebaseEnv({
      VITE_FIREBASE_API_KEY: 'key-for-test',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-kune.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'demo-kune',
      VITE_FIREBASE_STORAGE_BUCKET: 'demo-kune.firebasestorage.app',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '12345',
      VITE_FIREBASE_APP_ID: '1:12345:web:abc123',
    })

    expect(config?.projectId).toBe('demo-kune')
    expect(config?.appId).toBe('1:12345:web:abc123')
  })

  it('sinaliza configuração parcial sem incluir os valores na mensagem', () => {
    expect(() =>
      parseFirebaseEnv({ VITE_FIREBASE_API_KEY: 'key-for-test' }),
    ).toThrow(/VITE_FIREBASE_PROJECT_ID/)
  })
})
