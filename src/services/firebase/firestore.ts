import { getFirestore } from 'firebase/firestore/lite'
import { firebaseApp } from './client'

export function getFirebaseFirestore() {
  return firebaseApp ? getFirestore(firebaseApp) : null
}
