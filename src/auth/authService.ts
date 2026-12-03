import type { AuthSessionUser, AuthUserRecord } from '../types/domain';
import { generateId } from '../utils/dates';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function derivePasswordHash(password: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

export function validateRegistrationInput(input: {
  name: string;
  email: string;
  password: string;
}): { valid: boolean; error?: string } {
  if (!input.name.trim() || input.name.trim().length < 2) {
    return { valid: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!EMAIL_PATTERN.test(input.email.trim().toLowerCase())) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (input.password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  return { valid: true };
}

export async function createLocalAuthRecord(
  input: { name: string; email: string; password: string },
  existingUsers: AuthUserRecord[]
): Promise<{ record?: AuthUserRecord; error?: string }> {
  const validation = validateRegistrationInput(input);
  if (!validation.valid) {
    return { error: validation.error };
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (existingUsers.some((u) => u.email === normalizedEmail)) {
    return { error: 'An account with this email already exists. Please sign in instead.' };
  }

  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const passwordHashHex = await derivePasswordHash(input.password, saltHex);

  const record: AuthUserRecord = {
    id: generateId('usr'),
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHashHex,
    saltHex,
    createdAt: new Date().toISOString(),
  };

  return { record };
}

export async function verifyLocalCredentials(
  email: string,
  password: string,
  existingUsers: AuthUserRecord[]
): Promise<{ user?: AuthSessionUser; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail) || !password) {
    return { error: 'Enter your email address and password to sign in.' };
  }

  const match = existingUsers.find((u) => u.email === normalizedEmail);
  if (!match) {
    return { error: 'Invalid email or password.' };
  }

  const candidateHash = await derivePasswordHash(password, match.saltHex);
  if (!constantTimeEquals(candidateHash, match.passwordHashHex)) {
    return { error: 'Invalid email or password.' };
  }

  return {
    user: {
      id: match.id,
      name: match.name,
      email: match.email,
    },
  };
}
