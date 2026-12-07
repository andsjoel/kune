import { getAuth } from 'firebase/auth'
import { firebaseApp } from './client'

export function getFirebaseAuth() {
  return firebaseApp ? getAuth(firebaseApp) : null
}
