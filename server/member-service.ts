import { randomInt, randomUUID } from 'node:crypto'
import { FieldValue, type DocumentSnapshot } from '@google-cloud/firestore'
import { z } from 'zod'
import { HOUSE } from '../src/config/house.js'
import { AccessError } from './access-error.js'
import { scaleService } from './scale-service.js'
import { isAssignableResident } from '../src/features/routines/scale.js'
import {
  serviceRecord,
  routineRecord,
  type ServiceDraft,
  type RoutineDraft,
} from '../src/features/routines/planning-schema.js'
import { phoneEmail } from '../src/features/auth/credentials.js'
import {
  sharedAreaWrite,
  type SharedAreaWrite,
} from '../src/features/areas/shared-area-schema.js'
import {
  activation,
  directoryMember,
  groupDraft,
  houseDetails,
  invitation,
  memberDraft,
  profileDraft,
} from '../src/features/members/member-access-schema.js'
import type { MemberFirebase } from './member-firebase.js'
import type { avatarStorage } from './avatar-storage.js'
import {
  avatarInterval,
  avatarLimit,
  avatarReference,
} from '../src/lib/avatar-reference.js'

const storedMember = directoryMember.required({ phone: true }).extend({
  expiresAt: z.number().optional(),
  failures: z.number().optional(),
  lock: z.number().optional(),
})
const storedGroup = groupDraft.extend({ members: z.array(z.string()) })
export type Member = z.infer<typeof storedMember>
const week = 7 * 86400000
const maxAttempts = 5
const resetPassword = '123456'

function newCode() {
  let code: string
  do {
    code = String(randomInt(0, 1000000)).padStart(6, '0')
  } while (code === resetPassword)
  return { code, expiresAt: Date.now() + week, failures: 0 }
}

export function memberService({ auth, db }: MemberFirebase) {
  const people = db.collection('houseMembers')
  const phones = db.collection('houseMemberPhones')
  const groups = db.collection('houseGroups')
  const home = db.collection('houses').doc(HOUSE.id)
  const areas = home.collection('areas')
  const services = home.collection('services')
  const routines = home.collection('routines')
  const grants = db.collection('accountAccess')
  function read(snapshot: DocumentSnapshot) {
    if (!snapshot.exists) throw new AccessError(404, 'Morador não encontrado.')
    return storedMember.parse({ id: snapshot.id, ...snapshot.data() })
  }
  async function authorized(header: string | undefined, admin = false) {
    if (!header?.startsWith('Bearer '))
      throw new AccessError(401, 'Entre na sua conta.')
    const { uid } = await auth
      .verifyIdToken(header.slice(7), true)
      .catch(() => {
        throw new AccessError(401, 'Entre na sua conta novamente.')
      })
    const grant = (await grants.doc(uid).get()).data()
    if (grant?.active !== true || (admin && grant.role !== 'admin'))
      throw new AccessError(403, 'Ação disponível para gestores da casa.')
    return { uid, admin: grant.role === 'admin' }
  }
  async function byPhone(phone: string) {
    const index = (await phones.doc(phone).get()).data()
    if (!index?.memberId) return undefined
    const member = await people.doc(index.memberId as string).get()
    return member.exists ? read(member) : undefined
  }
  async function directory(admin: boolean, viewer?: string) {
    const [rows, families, info, spaces, serviceRows, routineRows] =
      await Promise.all([
        people.get(),
        groups.get(),
        home.get(),
        areas.get(),
        services.get(),
        routines.get(),
      ])
    const memberIds = rows.docs.map(({ id }) => id)
    return {
      admin,
      services: serviceRows.docs
        .map((doc) => serviceRecord.parse({ ...doc.data(), id: doc.id }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      routines: routineRows.docs
        .map((doc) => routineRecord.parse({ ...doc.data(), id: doc.id }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      members: rows.docs
        .map((snapshot) => {
          const m = read(snapshot)
          return {
            id: m.id,
            name: m.name,
            avatar: m.avatar,
            ...(m.id === viewer && m.avatarUpdatedAt !== undefined
              ? { avatarUpdatedAt: m.avatarUpdatedAt }
              : {}),
            status: m.status,
            admin: m.admin,
            ...(admin ? { phone: m.phone, code: m.code } : {}),
          }
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      groups: families.docs
        .map((snapshot) => ({
          ...storedGroup.parse(snapshot.data()),
          id: snapshot.id,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      areas: spaces.docs
        .map((snapshot) => {
          const { excludedIds, ...area } = sharedAreaWrite.parse(
            snapshot.data(),
          )
          return {
            ...area,
            id: snapshot.id,
            responsibleIds: memberIds.filter((id) =>
              area.access === 'shared'
                ? !excludedIds.includes(id)
                : area.responsibleIds.includes(id),
            ),
          }
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      house: houseDetails.parse({
        name: HOUSE.name,
        zip: '',
        address: '',
        district: '',
        started: '',
        ...info.data(),
      }),
    }
  }
  async function add(data: z.infer<typeof memberDraft>, existingUid?: string) {
    const doc = people.doc(existingUid ?? randomUUID())
    const index = phones.doc(data.phone)
    if (!existingUid) {
      const existing = await auth
        .getUserByEmail(phoneEmail(data.phone))
        .catch((error) => {
          if (error.code === 'auth/user-not-found') return null
          throw error
        })
      if (existing)
        throw new AccessError(409, 'Já existe uma conta com esse celular.')
    }
    return db.runTransaction(async (tx) => {
      if ((await tx.get(index)).exists)
        throw new AccessError(409, 'Esse celular já está cadastrado.')
      const member = {
        ...data,
        avatar: '',
        status: existingUid ? ('active' as const) : ('pending' as const),
        ...(existingUid ? { admin: true } : newCode()),
      }
      tx.create(doc, member)
      tx.create(index, { memberId: doc.id })
      return { id: doc.id, ...member }
    })
  }
  async function setProfile(
    uid: string,
    profile: z.infer<typeof profileDraft>,
  ) {
    const doc = people.doc(uid)
    await db.runTransaction(async (tx) => {
      const member = await tx.get(doc)
      if (member.exists) {
        const { name, avatar } = profile
        tx.update(
          doc,
          avatar !== undefined &&
            !avatarReference.test(member.get('avatar') ?? '')
            ? { name, avatar }
            : { name },
        )
      }
    })
  }
  async function uploadAvatar(
    uid: string,
    name: string,
    encoded: string,
    storage: ReturnType<typeof avatarStorage>,
  ) {
    const bytes = Buffer.from(encoded, 'base64')
    if (
      bytes.length < 5 ||
      bytes.length > avatarLimit ||
      !bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ||
      !bytes.subarray(-2).equals(Buffer.from([0xff, 0xd9]))
    )
      throw new AccessError(400, 'Envie uma imagem JPEG de até 256 KB.')
    const doc = people.doc(uid)
    const version = randomUUID()
    const path = `avatars/${uid}/${version}.jpg`
    const previous = await db.runTransaction(async (tx) => {
      const member = read(await tx.get(doc))
      const pending = await tx.get(doc.collection('avatar').doc('upload'))
      const now = Date.now()
      if (member.status !== 'active')
        throw new AccessError(403, 'Acesso disponível para moradores ativos.')
      if ((member.avatarUpdatedAt ?? 0) + avatarInterval > now)
        throw new AccessError(
          429,
          'Você pode trocar a foto uma vez a cada sete dias.',
        )
      if (pending.exists && (pending.get('expiresAt') ?? 0) > now)
        throw new AccessError(409, 'Já há um envio de foto em andamento.')
      tx.set(pending.ref, { version, expiresAt: now + 120_000 })
      return avatarReference.exec(member.avatar)
    })
    const pendingRef = doc.collection('avatar').doc('upload')
    const clear = async () =>
      db.runTransaction(async (tx) => {
        if ((await tx.get(pendingRef)).get('version') === version)
          tx.delete(pendingRef)
      })
    try {
      await storage.save(path, bytes)
      await db.runTransaction(async (tx) => {
        const pending = await tx.get(pendingRef)
        if (pending.get('version') !== version)
          throw new AccessError(409, 'O envio expirou. Tente novamente.')
        tx.update(doc, {
          name,
          avatar: `kune-avatar:${uid}:${version}`,
          avatarUpdatedAt: Date.now(),
        })
        tx.delete(pendingRef)
      })
    } catch (error) {
      // A retried commit can have succeeded despite a transport failure.
      const latest = await doc.get().catch(() => undefined)
      if (!latest || latest.get('avatar') !== `kune-avatar:${uid}:${version}`) {
        if (latest)
          await storage
            .remove(path)
            .then(clear)
            .catch(() => undefined)
        throw error
      }
    }
    if (previous?.[1] === uid)
      await storage
        .remove(`avatars/${uid}/${previous[2]}.jpg`)
        .catch(() => undefined)
  }
  async function readAvatar(
    reference: string,
    storage: ReturnType<typeof avatarStorage>,
  ) {
    const match = avatarReference.exec(reference)
    if (!match) throw new AccessError(404, 'Foto não encontrada.')
    const member = await people.doc(match[1]).get()
    if (member.get('avatar') !== reference)
      throw new AccessError(404, 'Foto não encontrada.')
    return { image: await storage.load(`avatars/${match[1]}/${match[2]}.jpg`) }
  }
  async function setManager(actorUid: string, id: string, manager: boolean) {
    if (actorUid === id)
      throw new AccessError(403, 'Outro gestor precisa alterar o seu perfil.')
    if (actorUid === id)
      throw new AccessError(403, 'Outro gestor precisa alterar o seu perfil.')
    await db.runTransaction(async (tx) => {
      const doc = people.doc(id)
      const grant = grants.doc(id)
      const [actor, target, managers] = await Promise.all([
        tx.get(grants.doc(actorUid)),
        tx.get(doc),
        tx.get(grants.where('role', '==', 'admin')),
      ])
      const member = read(target)
      if (actor.get('active') !== true || actor.get('role') !== 'admin')
        throw new AccessError(403, 'Ação disponível para gestores da casa.')
      if ((member.lock ?? 0) > Date.now())
        throw new AccessError(409, 'Aguarde a operação em andamento.')
      if (
        !manager &&
        !managers.docs.some(
          (item) => item.id !== id && item.get('active') === true,
        )
      )
        throw new AccessError(
          409,
          'A casa precisa ter pelo menos um gestor ativo.',
        )
      tx.update(doc, { admin: manager })
      tx.set(grant, { role: manager ? 'admin' : 'resident' }, { merge: true })
    })
  }
  async function updateMember(id: string, data: z.infer<typeof memberDraft>) {
    const doc = people.doc(id)
    const previous = await db.runTransaction(async (tx) => {
      const member = read(await tx.get(doc))
      if ((member.lock ?? 0) > Date.now())
        throw new AccessError(
          409,
          'Esse morador está ativando a conta. Tente novamente.',
        )
      const index = await tx.get(phones.doc(data.phone))
      if (index.exists && index.data()?.memberId !== id)
        throw new AccessError(409, 'Esse celular já está cadastrado.')
      if (member.phone !== data.phone)
        tx.set(phones.doc(data.phone), { memberId: id })
      tx.update(doc, { lock: Date.now() + 60000 })
      return member
    })
    let identityChanged = false
    try {
      const phoneChanged = previous.phone !== data.phone
      if (phoneChanged) {
        const user = await auth.getUser(id).catch((error) => {
          if (error.code === 'auth/user-not-found') return null
          throw error
        })
        if (user) {
          await auth.updateUser(id, {
            email: phoneEmail(data.phone),
            emailVerified: false,
          })
          identityChanged = true
        } else {
          const conflict = await auth
            .getUserByEmail(phoneEmail(data.phone))
            .catch((error) => {
              if (error.code === 'auth/user-not-found') return null
              throw error
            })
          if (conflict)
            throw new AccessError(409, 'Já existe uma conta com esse celular.')
        }
      }
      const batch = db.batch()
      batch.update(doc, {
        ...data,
        ...(phoneChanged && previous.status !== 'active' ? newCode() : {}),
        lock: FieldValue.delete(),
      })
      if (phoneChanged) {
        batch.delete(phones.doc(previous.phone))
        if (identityChanged)
          batch.set(
            grants.doc(id),
            { email: phoneEmail(data.phone) },
            { merge: true },
          )
      }
      await batch.commit()
      if (identityChanged) await auth.revokeRefreshTokens(id)
    } catch (error) {
      if (!identityChanged) {
        const rollback = db.batch()
        rollback.update(doc, { lock: FieldValue.delete() })
        if (previous.phone !== data.phone)
          rollback.delete(phones.doc(data.phone))
        await rollback.commit()
      }
      if ((error as { code?: string }).code === 'auth/email-already-exists')
        throw new AccessError(409, 'Já existe uma conta com esse celular.')
      throw error
    }
  }
  async function reset(id: string) {
    const doc = people.doc(id)
    const member = await db.runTransaction(async (tx) => {
      const m = read(await tx.get(doc))
      if (m.admin && m.status === 'active')
        throw new AccessError(
          403,
          'Redefina a senha do administrador pelo Firebase.',
        )
      if ((m.lock ?? 0) > Date.now())
        throw new AccessError(409, 'Aguarde a operação em andamento.')
      tx.update(doc, { lock: Date.now() + 60000 })
      return m
    })
    try {
      const user = await auth.getUser(id).catch((error) => {
        if (error.code === 'auth/user-not-found') return null
        throw error
      })
      if (user) {
        await auth.updateUser(id, { disabled: true, password: resetPassword })
        await auth.revokeRefreshTokens(id)
      }
      const batch = db.batch()
      batch.update(doc, {
        ...newCode(),
        status: user ? 'reset' : member.status,
        lock: FieldValue.delete(),
      })
      if (user) batch.set(grants.doc(id), { active: false }, { merge: true })
      await batch.commit()
    } catch (error) {
      await doc.update({ lock: FieldValue.delete() })
      throw error
    }
  }
  async function verify(data: z.infer<typeof invitation>, reserve = false) {
    const index = phones.doc(data.phone)
    const result = await db.runTransaction(async (tx) => {
      const match = (await tx.get(index)).data()
      if (!match?.memberId) return { invalid: true } as const
      const doc = people.doc(match.memberId as string)
      const member = read(await tx.get(doc))
      if (
        member.phone !== data.phone ||
        member.status === 'active' ||
        !member.expiresAt ||
        member.expiresAt < Date.now()
      )
        return { invalid: true } as const
      if ((member.failures ?? 0) >= maxAttempts)
        return { blocked: true } as const
      if (member.code !== data.code) {
        tx.update(doc, { failures: FieldValue.increment(1) })
        return { invalid: true } as const
      }
      if ((member.lock ?? 0) > Date.now())
        throw new AccessError(409, 'Aguarde a operação em andamento.')
      if (reserve) tx.update(doc, { lock: Date.now() + 60000 })
      return { member, doc } as const
    })
    if ('blocked' in result)
      throw new AccessError(429, 'Peça um novo código ao administrador.')
    if ('invalid' in result)
      throw new AccessError(
        400,
        'Convite inválido ou vencido para este celular.',
      )
    return result
  }
  async function activate(data: z.infer<typeof activation>) {
    if (data.password === resetPassword || data.password === data.code)
      throw new AccessError(
        400,
        'Escolha uma senha diferente do código e de 123456.',
      )
    const { member, doc } = await verify(data, true)
    const email = phoneEmail(member.phone)
    try {
      const user = await auth.getUser(member.id).catch((error) => {
        if (error.code === 'auth/user-not-found') return null
        throw error
      })
      if (user)
        await auth.updateUser(member.id, {
          password: data.password,
          disabled: false,
          email,
        })
      else
        await auth.createUser({
          uid: member.id,
          email,
          password: data.password,
          displayName: member.name,
        })
      const batch = db.batch()
      batch.update(doc, {
        status: 'active',
        code: FieldValue.delete(),
        expiresAt: FieldValue.delete(),
        failures: FieldValue.delete(),
        lock: FieldValue.delete(),
      })
      batch.set(grants.doc(member.id), {
        active: true,
        email,
        role: member.admin ? 'admin' : 'resident',
      })
      await batch.commit()
    } catch (error) {
      await doc.update({ lock: FieldValue.delete() })
      throw error
    }
  }
  async function saveGroup(
    id: string | undefined,
    data: z.infer<typeof groupDraft>,
  ) {
    const ids = [...new Set(data.members)]
    const doc = id ? groups.doc(id) : groups.doc()
    await db.runTransaction(async (tx) => {
      const [all, members] = await Promise.all([
        tx.get(groups),
        Promise.all(ids.map((id) => tx.get(people.doc(id)))),
      ])
      if (id && !all.docs.some((group) => group.id === id))
        throw new AccessError(404, 'Esse núcleo já foi excluído.')
      if (members.some((member) => !member.exists))
        throw new AccessError(400, 'Selecione moradores da casa.')
      for (const other of all.docs) {
        if (other.id === doc.id) continue
        const previous = storedGroup.parse(other.data())
        const remaining = previous.members.filter(
          (memberId) => !ids.includes(memberId),
        )
        if (remaining.length !== previous.members.length)
          tx.update(other.ref, { members: remaining })
      }
      tx.set(doc, { ...data, members: ids })
    })
  }
  async function removeGroup(id: string) {
    await groups.doc(id).delete()
  }
  async function saveHouse(details: z.infer<typeof houseDetails>) {
    await home.set(details, { merge: true })
  }
  async function saveArea(id: string | undefined, data: SharedAreaWrite) {
    const ref = id ? areas.doc(id) : areas.doc()
    await db.runTransaction(async (tx) => {
      const [residents, existing] = await Promise.all([
        tx.get(people),
        tx.get(ref),
      ])
      if (id && !existing.exists)
        throw new AccessError(404, 'Ambiente não encontrado.')
      const selection = [
        ...new Set(
          data.access === 'shared' ? data.excludedIds : data.responsibleIds,
        ),
      ]
      const ids = residents.docs.map((resident) => resident.id)
      if (selection.some((memberId) => !ids.includes(memberId)))
        throw new AccessError(400, 'Selecione moradores da casa.')
      tx.set(ref, {
        ...data,
        responsibleIds: data.access === 'private' ? selection : [],
        excludedIds: data.access === 'shared' ? selection : [],
      })
    })
  }
  async function removeArea(id: string) {
    await db.runTransaction(async (tx) => {
      const [configured, legacyServices] = await Promise.all([
        tx.get(routines),
        tx.get(services.where('areaId', '==', id)),
      ])
      const legacyIds = new Set(legacyServices.docs.map((doc) => doc.id))
      if (
        configured.docs.some((doc) => {
          const routine = routineRecord.parse({ ...doc.data(), id: doc.id })
          return (
            routine.areaId === id ||
            (!routine.areaId && legacyIds.has(routine.serviceId))
          )
        })
      )
        throw new AccessError(
          409,
          'Mova as rotinas vinculadas para outro ambiente antes de excluir.',
        )
      tx.delete(areas.doc(id))
    })
  }
  async function saveService(id: string | undefined, data: ServiceDraft) {
    const ref = id ? services.doc(id) : services.doc()
    await db.runTransaction(async (tx) => {
      const current = await tx.get(ref)
      if (id && !current.exists)
        throw new AccessError(404, 'Serviço não encontrado.')
      tx.set(ref, data, { merge: true })
    })
  }
  async function saveRoutine(id: string | undefined, data: RoutineDraft) {
    if (!id && data.frequency === 'once')
      throw new AccessError(
        400,
        'Use uma tarefa avulsa para uma atividade única.',
      )
    const currentHouse = await directory(false)
    const area = currentHouse.areas.find((item) => item.id === data.areaId)
    const eligible = new Set(
      currentHouse.members
        .filter(
          (member) =>
            isAssignableResident(member) &&
            area?.responsibleIds.includes(member.id),
        )
        .map(({ id }) => id),
    )
    if (
      [...data.participants, data.assignee].some(
        (memberId) => memberId && !eligible.has(memberId),
      )
    )
      throw new AccessError(400, 'Escolha responsáveis elegíveis do ambiente.')
    if (
      data.groupId &&
      !currentHouse.groups.some(
        (group) =>
          group.id === data.groupId &&
          group.members.some((memberId) => eligible.has(memberId)),
      )
    )
      throw new AccessError(
        400,
        'Escolha um núcleo com responsáveis elegíveis no ambiente.',
      )
    const ref = id ? routines.doc(id) : routines.doc()
    await db.runTransaction(async (tx) => {
      const [service, current, areaRecord] = await Promise.all([
        tx.get(services.doc(data.serviceId)),
        tx.get(ref),
        tx.get(areas.doc(data.areaId)),
      ])
      if (!service.exists)
        throw new AccessError(400, 'Selecione um serviço cadastrado.')
      if (!areaRecord.exists)
        throw new AccessError(400, 'Selecione um ambiente cadastrado.')
      if (id && !current.exists)
        throw new AccessError(404, 'Rotina não encontrada.')
      tx.set(ref, data)
    })
  }

  return {
    ...scaleService(db, () => directory(false)),
    authorized,
    directory,
    add,
    byPhone,
    setProfile,
    uploadAvatar,
    readAvatar,
    updateMember,
    reset,
    verify,
    activate,
    setManager,
    saveGroup,
    removeGroup,
    saveHouse,
    saveArea,
    removeArea,
    saveService,
    saveRoutine,
  }
}
export type MemberService = ReturnType<typeof memberService>
