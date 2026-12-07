import { FirebaseError } from 'firebase/app'

export function accessErrorMessage(error: unknown, activation: boolean) {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/email-already-in-use':
        return activation
          ? 'Já existe uma conta para este celular. Use a senha da tentativa anterior ou entre pelo login.'
          : 'Celular ou senha incorretos.'
      case 'auth/too-many-requests':
        return 'Muitas tentativas. Aguarde um pouco e tente novamente.'
      case 'auth/user-disabled':
        return 'Se sua senha foi redefinida, use Primeiro acesso com o novo convite.'
      case 'auth/operation-not-allowed':
      case 'auth/configuration-not-found':
        return 'O acesso por e-mail e senha ainda precisa ser ativado no Firebase.'
      case 'auth/network-request-failed':
      case 'unavailable':
        return 'A conexão falhou. Tente novamente.'
      case 'permission-denied':
        return activation
          ? 'Confira se o convite está válido para este celular.'
          : 'Seu acesso ainda não foi liberado no Firebase.'
      default:
        return 'Não foi possível concluir. Tente novamente.'
    }
  }
  return error instanceof Error
    ? error.message
    : 'Não foi possível concluir. Tente novamente.'
}
