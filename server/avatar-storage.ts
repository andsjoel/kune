import type { MemberFirebase } from './member-firebase.js'
import { AccessError } from './access-error.js'

export function avatarStorage({ auth }: MemberFirebase, bucket: string) {
  async function request(path: string, options?: RequestInit) {
    const credential = auth.app.options.credential
    const token = await credential?.getAccessToken()
    if (!token?.access_token)
      throw new AccessError(503, 'Storage indisponível.')
    const result = await fetch('https://storage.googleapis.com/' + path, {
      ...options,
      headers: {
        ...options?.headers,
        Authorization: 'Bearer ' + token.access_token,
      },
      signal: AbortSignal.timeout(12_000),
    })
    if (!result.ok && result.status !== 404) {
      console.error('avatar-storage', result.status)
      throw new AccessError(
        503,
        'Não foi possível acessar as fotos. Tente novamente.',
      )
    }
    return result
  }
  const base = `storage/v1/b/${encodeURIComponent(bucket)}/o/`
  return {
    async save(path: string, bytes: Buffer) {
      const query = new URLSearchParams({
        uploadType: 'media',
        name: path,
        ifGenerationMatch: '0',
      })
      const result = await request(
        `upload/storage/v1/b/${encodeURIComponent(bucket)}/o?${query}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'image/jpeg' },
          body: new Uint8Array(bytes),
        },
      )
      if (!result.ok)
        throw new AccessError(503, 'Bucket de fotos indisponível.')
    },
    async load(path: string) {
      const result = await request(
        base + encodeURIComponent(path) + '?alt=media',
      )
      if (!result.ok) throw new AccessError(404, 'Foto não encontrada.')
      return Buffer.from(await result.arrayBuffer()).toString('base64')
    },
    async remove(path: string) {
      await request(base + encodeURIComponent(path), { method: 'DELETE' })
    },
  }
}
