import { avatarLimit } from '@/lib/avatar-reference'

export async function prepareAvatar(file: File) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw new Error('Escolha uma foto JPG, PNG ou WebP de até 12 MB.')
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('Não foi possível abrir essa foto.')
  })
  try {
    const size = Math.min(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.min(384, size)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Não foi possível preparar a foto.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    const preview = canvas.toDataURL('image/jpeg', 0.82)
    const imageData = preview.split(',')[1]
    if (!imageData || imageData.length > Math.ceil(avatarLimit / 3) * 4)
      throw new Error('A foto ficou grande demais.')
    return { preview, imageData }
  } finally {
    image.close()
  }
}
