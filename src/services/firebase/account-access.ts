import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth'
import { doc, getDoc, writeBatch } from 'firebase/firestore/lite'
import { z } from 'zod'
import { memberRequest } from '@/features/members/member-access-api'
import { getFirebaseAuth } from './auth'
import { getFirebaseFirestore } from './firestore'

function services() {
  const auth = getFirebaseAuth()
  const database = getFirebaseFirestore()
  if (!auth || !database)
    throw new Error('O Firebase ainda não está configurado neste ambiente.')
  return { auth, database }
}

export function observeAccount(
  onChange: (user: User | null) => void,
  onError: (error: Error) => void,
) {
  try {
    return onAuthStateChanged(services().auth, onChange, onError)
  } catch (error) {
    onError(
      error instanceof Error
        ? error
        : new Error('Não foi possível iniciar o acesso.'),
    )
    return () => {}
  }
}

export async function readAccountAccess(uid: string) {
  const { database } = services()
  const snapshot = await getDoc(doc(database, 'accountAccess', uid))
  return snapshot.data()?.active === true
}

export async function loginAccount(email: string, password: string) {
  const { auth } = services()
  const { user } = await signInWithEmailAndPassword(auth, email, password)
  try {
    if (!(await readAccountAccess(user.uid)))
      throw new Error('O acesso deste celular ainda não foi liberado.')
    return user.uid
  } catch (error) {
    await signOut(auth)
    throw error
  }
}

async function readRegistrationDocument(
  collection: 'firstAccessRegistrations' | 'firstAccessInvites',
  id: string,
) {
  const { database } = services()
  try {
    return (await getDoc(doc(database, collection, id))).data()
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied')
      return undefined
    throw error
  }
}

export async function hasFirstAccessRegistration(email: string) {
  const pending = await memberRequest('lookup', {
    phone: email.split('@')[0],
  }).catch(() => null)
  if (z.object({ pending: z.literal(true) }).safeParse(pending).success)
    return true
  return !!(await readRegistrationDocument('firstAccessRegistrations', email))
}

export async function checkFirstAccessInvite(email: string, code: string) {
  if (/^\d{6}$/.test(code)) {
    const result = await memberRequest('verify', {
      phone: email.split('@')[0],
      code,
    })
    return z.object({ name: z.string() }).parse(result).name
  }
  const grant = await readRegistrationDocument('firstAccessInvites', code)
  if (!grant || grant.email !== email) {
    throw new Error('Convite inválido, expirado ou associado a outro celular.')
  }
  return typeof grant.displayName === 'string'
    ? grant.displayName.trim().slice(0, 80)
    : ''
}

export async function activateAccount(
  email: string,
  password: string,
  code: string,
) {
  if (/^\d{6}$/.test(code)) {
    await memberRequest('activate', {
      phone: email.split('@')[0],
      code,
      password,
    })
    return loginAccount(email, password)
  }
  const { auth, database } = services()
  const invite = doc(database, 'firstAccessInvites', code)
  const registration = doc(database, 'firstAccessRegistrations', email)
  if (!(await hasFirstAccessRegistration(email))) {
    throw new Error('O pré-cadastro deste celular não está mais ativo.')
  }
  await checkFirstAccessInvite(email, code)

  // Reuse an Auth identity left by an interrupted activation only with the same credentials.
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password,
  ).catch((error: unknown) => {
    if (
      error instanceof FirebaseError &&
      error.code === 'auth/email-already-in-use'
    ) {
      return signInWithEmailAndPassword(auth, email, password)
    }
    throw error
  })
  const uid = credential.user.uid
  const batch = writeBatch(database)
  batch.set(doc(database, 'accountAccess', uid), {
    active: true,
    email,
    inviteId: code,
  })
  batch.delete(invite)
  batch.delete(registration)
  try {
    await batch.commit()
    return uid
  } catch (error) {
    // The commit may have reached the server before the connection failed.
    if (await readAccountAccess(uid).catch(() => false)) return uid
    await signOut(auth)
    throw error
  }
}

export async function logoutAccount() {
  await signOut(services().auth)
}
