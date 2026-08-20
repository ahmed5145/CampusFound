import 'server-only'

export type AcceptedImageMime = 'image/jpeg' | 'image/png' | 'image/webp'

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) {
    return false
  }

  return signature.every((value, index) => bytes[index] === value)
}

function isWebp(bytes: Uint8Array): boolean {
  if (bytes.length < 12) {
    return false
  }

  const riff = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
  const webp = bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  return riff && webp
}

/** Detect image MIME from file magic bytes (not the client-asserted Content-Type). */
export function detectImageMimeFromBytes(bytes: Uint8Array): AcceptedImageMime | null {
  if (startsWith(bytes, JPEG_SIGNATURE)) {
    return 'image/jpeg'
  }

  if (startsWith(bytes, PNG_SIGNATURE)) {
    return 'image/png'
  }

  if (isWebp(bytes)) {
    return 'image/webp'
  }

  return null
}

export async function detectImageMimeFromBlob(blob: Blob): Promise<AcceptedImageMime | null> {
  const header = new Uint8Array(await blob.slice(0, 16).arrayBuffer())
  return detectImageMimeFromBytes(header)
}
