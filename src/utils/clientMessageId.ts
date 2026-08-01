export interface ClientCryptoProvider {
  randomUUID?: () => string;
  getRandomValues?: (values: Uint8Array) => Uint8Array;
}

let legacySequence = 0;

function availableCrypto(): ClientCryptoProvider | null {
  return typeof globalThis.crypto === 'undefined' ? null : globalThis.crypto;
}

function legacyRandomBytes(): Uint8Array {
  const bytes = new Uint8Array(16);
  const timestamp = Date.now();
  const highResolutionTime = typeof globalThis.performance?.now === 'function'
    ? Math.floor(globalThis.performance.now() * 1_000)
    : 0;

  legacySequence = (legacySequence + 1) >>> 0;

  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256);
  }

  for (let index = 0; index < 6; index += 1) {
    bytes[index] ^= Math.floor(timestamp / (256 ** index)) & 0xff;
  }
  bytes[10] ^= highResolutionTime & 0xff;
  bytes[11] ^= (highResolutionTime >>> 8) & 0xff;

  // A per-page monotonic suffix prevents collisions even if time and Math.random repeat.
  bytes[12] = (legacySequence >>> 24) & 0xff;
  bytes[13] = (legacySequence >>> 16) & 0xff;
  bytes[14] = (legacySequence >>> 8) & 0xff;
  bytes[15] = legacySequence & 0xff;

  return bytes;
}

function formatUuidV4(bytes: Uint8Array): string {
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createClientMessageId(
  cryptoProvider: ClientCryptoProvider | null = availableCrypto(),
): string {
  if (typeof cryptoProvider?.randomUUID === 'function') {
    return cryptoProvider.randomUUID();
  }

  const bytes = typeof cryptoProvider?.getRandomValues === 'function'
    ? cryptoProvider.getRandomValues(new Uint8Array(16))
    : legacyRandomBytes();

  return formatUuidV4(bytes);
}
