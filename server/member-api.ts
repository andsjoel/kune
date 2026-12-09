import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'
import { z } from 'zod'
import {
  serviceDraft,
  routineDraft,
  adHocDraft,
  blockingPeriods,
  scaleDistribution,
} from '../src/features/routines/planning-schema.js'
import { phoneSchema } from '../src/features/auth/credentials.js'
import { sharedAreaWrite } from '../src/features/areas/shared-area-schema.js'
import {
  activation,
  directoryId as id,
  groupDraft,
  houseDetails,
  invitation,
  memberDraft,
  profileDraft,
} from '../src/features/members/member-access-schema.js'
import { connectMemberFirebase } from './member-firebase.js'
import { AccessError } from './access-error.js'
import { memberService, type MemberService } from './member-service.js'
import { billMonth, billWrite } from '../src/features/finances/bill-schema.js'
import { billRepository } from './bill-repository.js'
import { shoppingRepository } from './shopping-repository.js'
import { avatarStorage } from './avatar-storage.js'
import { avatarLimit, avatarReference } from '../src/lib/avatar-reference.js'
import { shoppingCommand } from '../src/features/shopping/market-schema.js'

const actionSchema = z.enum([
  'directory',
  'read-shopping',
  'watch-shopping',
  'shopping-history',
  'change-shopping',
  'list-bills',
  'save-bill',
  'set-bill-payment',
  'set-manager',
  'add',
  'edit',
  'reset',
  'profile',
  'upload-avatar',
  'read-avatar',
  'save-group',
  'remove-group',
  'save-area',
  'remove-area',
  'save-service',
  'save-routine',
  'read-week',
  'list-occurrences',
  'preview-week',
  'confirm-week',
  'add-occurrence',
  'claim-occurrence',
  'complete-occurrence',
  'save-availability',
  'house',
  'lookup',
  'verify',
  'activate',
])
async function readJson(request: IncomingMessage) {
  const limit = Math.ceil(avatarLimit / 3) * 4 + 8192
  const parsed = (request as IncomingMessage & { body?: unknown }).body
  if (parsed !== undefined) {
    const body = typeof parsed === 'string' ? parsed : JSON.stringify(parsed)
    if (Buffer.byteLength(body) > limit)
      throw new AccessError(413, 'Dados acima do limite.')
    if (typeof parsed !== 'string') return parsed
    try {
      return JSON.parse(parsed) as unknown
    } catch {
      throw new AccessError(400, 'Dados inválidos.')
    }
  }
  let size = 0
  const parts: Buffer[] = []
  for await (const chunk of request) {
    const part = Buffer.from(chunk)
    size += part.length
    if (size > limit) throw new AccessError(413, 'Dados acima do limite.')
    parts.push(part)
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8')) as unknown
  } catch {
    throw new AccessError(400, 'Dados inválidos.')
  }
}
function send(response: ServerResponse, status: number, payload: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(payload))
}
export function createMemberHandler(env: Record<string, string | undefined>) {
  let service: MemberService | undefined
  let bills: ReturnType<typeof billRepository> | undefined
  let shopping: ReturnType<typeof shoppingRepository> | undefined
  let avatars: ReturnType<typeof avatarStorage> | undefined
  async function handle(request: IncomingMessage, response: ServerResponse) {
    if (request.method !== 'POST') {
      send(response, 405, { error: 'Método inválido.' })
      return
    }
    try {
      const raw = await readJson(request)
      const { action } = z.object({ action: actionSchema }).parse(raw)
      if (
        action !== 'upload-avatar' &&
        Buffer.byteLength(JSON.stringify(raw)) > 8192
      )
        throw new AccessError(413, 'Dados acima do limite.')
      if (!env.KUNE_FIREBASE_PROJECT)
        throw new AccessError(
          503,
          'Gestão de moradores indisponível neste servidor.',
        )
      if (!service || !bills || !shopping || !avatars) {
        const firebase = connectMemberFirebase(env)
        service = memberService(firebase)
        bills = billRepository(firebase.db)
        shopping = shoppingRepository(firebase.db)
        avatars = avatarStorage(
          firebase,
          env.KUNE_FIREBASE_STORAGE_BUCKET ??
            `${env.KUNE_FIREBASE_PROJECT}.firebasestorage.app`,
        )
      }
      if (action === 'lookup') {
        const { phone } = z.object({ phone: phoneSchema }).parse(raw)
        const member = await service.byPhone(phone)
        return send(response, 200, {
          pending:
            member?.phone === phone &&
            member.status !== 'active' &&
            (member.expiresAt ?? 0) > Date.now(),
        })
      }
      if (action === 'verify') {
        const { member } = await service.verify(invitation.parse(raw))
        return send(response, 200, { name: member.name })
      }
      if (action === 'activate') {
        await service.activate(activation.parse(raw))
        return send(response, 200, {})
      }
      const actor = await service.authorized(
        request.headers.authorization,
        ![
          'directory',
          'read-shopping',
          'watch-shopping',
          'shopping-history',
          'change-shopping',
          'list-bills',
          'profile',
          'upload-avatar',
          'read-avatar',
          'read-week',
          'list-occurrences',
          'claim-occurrence',
          'complete-occurrence',
          'save-availability',
        ].includes(action),
      )
      switch (action) {
        case 'read-shopping':
          return send(response, 200, await shopping.read())
        case 'shopping-history':
          return send(response, 200, await shopping.history())
        case 'change-shopping': {
          const { command } = z.object({ command: shoppingCommand }).parse(raw)
          return send(response, 200, await shopping.execute(command, actor.uid))
        }
        case 'watch-shopping': {
          response.writeHead(200, {
            'Content-Type': 'application/x-ndjson; charset=utf-8',
            'Cache-Control': 'no-store, no-transform',
            'X-Accel-Buffering': 'no',
          })
          response.flushHeaders()
          const timeout = setTimeout(() => response.end(), 55_000)
          const unsubscribe = shopping.watch(
            (state) => {
              if (!response.destroyed && !response.writableEnded)
                response.write(JSON.stringify(state) + '\n')
            },
            () => response.end(),
          )
          response.once('close', () => {
            clearTimeout(timeout)
            unsubscribe()
          })
          return
        }
        case 'set-manager': {
          const { id: memberId, manager } = z
            .object({ id, manager: z.boolean() })
            .parse(raw)
          await service.setManager(actor.uid, memberId, manager)
          break
        }
        case 'list-bills': {
          const { month } = z.object({ month: billMonth }).parse(raw)
          return send(response, 200, await bills.list(month))
        }
        case 'set-bill-payment': {
          const { billId, targetId, month, paid } = z
            .object({
              billId: id,
              targetId: id,
              month: billMonth,
              paid: z.boolean(),
            })
            .parse(raw)
          await bills.setPayment(billId, targetId, month, paid)
          break
        }
        case 'save-bill': {
          const { bill } = z.object({ bill: billWrite }).parse(raw)
          const { id: billId, ...data } = bill
          await bills.save(billId, data)
          break
        }
        case 'list-occurrences':
          return send(response, 200, await service.listOccurrences())
        case 'read-week':
        case 'preview-week': {
          const { week, distribution } = z
            .object({
              week: z.iso.date(),
              distribution: scaleDistribution.optional(),
            })
            .parse(raw)
          return send(
            response,
            200,
            action === 'read-week'
              ? await service.readWeek(week)
              : await service.preview(week, distribution),
          )
        }
        case 'confirm-week': {
          const { week, signature, distribution } = z
            .object({
              week: z.iso.date(),
              signature: z.string().regex(/^[a-f0-9]{64}$/),
              distribution: scaleDistribution.optional(),
            })
            .parse(raw)
          return send(
            response,
            200,
            await service.confirm(week, signature, distribution),
          )
        }
        case 'add-occurrence':
          await service.addAdHoc(adHocDraft.parse(raw))
          break
        case 'claim-occurrence':
        case 'complete-occurrence': {
          const task = z.object({ week: z.iso.date(), id }).parse(raw)
          await service.updateTask(
            task.week,
            task.id,
            actor.uid,
            action === 'claim-occurrence' ? 'claim' : 'complete',
          )
          break
        }
        case 'save-availability':
          await service.saveAvailability(
            actor.uid,
            z.object({ periods: blockingPeriods }).parse(raw).periods,
          )
          break
        case 'directory':
          return send(
            response,
            200,
            await service.directory(actor.admin, actor.uid),
          )
        case 'upload-avatar': {
          const { name, image } = profileDraft
            .pick({ name: true })
            .extend({
              image: z
                .string()
                .max(Math.ceil(avatarLimit / 3) * 4)
                .regex(/^[A-Za-z0-9+/]+={0,2}$/),
            })
            .parse(raw)
          await service.uploadAvatar(actor.uid, name, image, avatars)
          break
        }
        case 'read-avatar': {
          const { reference } = z
            .object({ reference: z.string().regex(avatarReference) })
            .parse(raw)
          return send(
            response,
            200,
            await service.readAvatar(reference, avatars),
          )
        }
        case 'add':
          return send(response, 201, await service.add(memberDraft.parse(raw)))
        case 'edit': {
          const { id: memberId, ...data } = memberDraft
            .extend({ id })
            .parse(raw)
          await service.updateMember(memberId, data)
          break
        }
        case 'reset':
          await service.reset(z.object({ id }).parse(raw).id)
          break
        case 'profile':
          await service.setProfile(actor.uid, profileDraft.parse(raw))
          break
        case 'save-group': {
          const { id: groupId, ...data } = groupDraft
            .extend({ id: id.optional() })
            .parse(raw)
          await service.saveGroup(groupId, data)
          break
        }
        case 'remove-group':
          await service.removeGroup(z.object({ id }).parse(raw).id)
          break
        case 'save-area': {
          const { id: areaId, ...data } = sharedAreaWrite
            .extend({ id: id.optional() })
            .parse(raw)
          await service.saveArea(areaId, data)
          break
        }
        case 'remove-area':
          await service.removeArea(z.object({ id }).parse(raw).id)
          break
        case 'save-service':
        case 'save-routine': {
          const { id: recordId } = z.object({ id: id.optional() }).parse(raw)
          if (action === 'save-service')
            await service.saveService(recordId, serviceDraft.parse(raw))
          else await service.saveRoutine(recordId, routineDraft.parse(raw))
          break
        }
        case 'house':
          await service.saveHouse(houseDetails.parse(raw))
          break
      }
      send(response, 200, {})
    } catch (error) {
      if (error instanceof AccessError)
        send(response, error.status, { error: error.message })
      else if (error instanceof z.ZodError)
        send(response, 400, {
          error: error.issues[0]?.message ?? 'Confira os dados informados.',
        })
      else {
        console.error(
          'member-api',
          error instanceof Error ? error.name : 'erro',
        )
        send(response, 503, {
          error: 'Não foi possível concluir. Tente novamente.',
        })
      }
    }
  }
  return handle
}

export function memberApi(env: Record<string, string | undefined>): Plugin {
  const handle = createMemberHandler(env)
  const configure = (server: Pick<ViteDevServer, 'middlewares'>) => {
    server.middlewares.use('/api/house-members', (request, response) => {
      void handle(request, response)
    })
  }
  return {
    name: 'kune-house-members',
    configureServer: configure,
    configurePreviewServer: configure,
  }
}
