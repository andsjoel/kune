import { useEffect, useState } from 'react'
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { HOUSE } from '@/config/house'
import { useAuth } from '@/features/auth/auth-context'
import { memberRequest } from '@/features/members/member-access-api'
import {
  purchaseReceipt,
  shoppingState,
  type ShoppingCommand,
  type ShoppingState,
} from './market-schema'

export function useMarket() {
  const { user } = useAuth()
  const client = useQueryClient()
  const uid = user?.uid
  const key = ['shopping', HOUSE.id, uid] as const
  const historyKey = [...key, 'history'] as const
  const mutationKey = [...key, 'change'] as const
  const busy = useIsMutating({ mutationKey }) > 0
  const [live, setLive] = useState(false)
  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () =>
      shoppingState.parse(
        await memberRequest('read-shopping', {}, user ?? undefined),
      ),
    structuralSharing: (previous, next) => {
      const oldState = previous as ShoppingState | undefined
      const nextState = next as ShoppingState
      return oldState && oldState.revision > nextState.revision
        ? oldState
        : nextState
    },
    refetchInterval: live ? false : 5000,
  })
  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    const marketKey = ['shopping', HOUSE.id, user.uid]
    let retry: ReturnType<typeof setTimeout>
    async function connect() {
      let received = false
      try {
        const token = await user!.getIdToken()
        const response = await fetch('/api/house-members', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify({ action: 'watch-shopping' }),
          signal: controller.signal,
        })
        if (!response.ok || !response.body)
          throw new Error('Sincronização indisponível.')
        const stream = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader()
        let buffer = ''
        try {
          while (!controller.signal.aborted) {
            const { done, value } = await stream.read()
            if (done) break
            buffer += value
            const lines = buffer.split('\n')
            buffer = lines.pop() ?? ''
            for (const line of lines) {
              if (!line) continue
              const state = shoppingState.parse(JSON.parse(line))
              const previous = client.getQueryData<ShoppingState>(marketKey)
              if (
                previous?.trip &&
                !state.trip &&
                state.revision > previous.revision
              )
                void client.invalidateQueries({
                  queryKey: [...marketKey, 'history'],
                })
              client.setQueryData(marketKey, state)
              received = true
              setLive(true)
            }
          }
        } finally {
          await stream.cancel().catch(() => undefined)
          stream.releaseLock()
        }
      } catch {
        received = false
      } finally {
        if (!controller.signal.aborted) {
          setLive(false)
          retry = setTimeout(() => void connect(), received ? 300 : 3000)
        }
      }
    }
    void connect()
    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [client, user])
  const change = useMutation({
    mutationKey,
    mutationFn: async (command: ShoppingCommand) =>
      shoppingState.parse(
        await memberRequest('change-shopping', { command }, user ?? undefined),
      ),
    onSuccess: (state, command) => {
      client.setQueryData(key, state)
      if (command.type === 'finish')
        void client.invalidateQueries({ queryKey: historyKey })
    },
    onError: (error) => toast.error(error.message),
  })
  return { query, change, live, busy, user }
}

export function useMarketHistory(enabled: boolean) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['shopping', HOUSE.id, user?.uid, 'history'],
    enabled: enabled && !!user,
    queryFn: async () =>
      purchaseReceipt
        .array()
        .parse(await memberRequest('shopping-history', {}, user ?? undefined)),
  })
}
