import { initializeApp } from 'firebase/app'
import { parseFirebaseEnv } from '@/config/firebase-env'

const config = parseFirebaseEnv(import.meta.env)
export const firebaseApp = config ? initializeApp(config, 'kune') : null
