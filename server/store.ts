import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_HARISVERSE_CONFIG } from '../src/shared/defaultConfig.ts';
import type {
  HarisVerseConfig,
  LeadStatus,
  StoredLead,
} from '../src/shared/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const CONFIG_FILE = path.resolve(DATA_DIR, 'config.json');
const LEADS_FILE = path.resolve(DATA_DIR, 'leads.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');

interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SESSION_SECRET;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function safeReadJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      return fallback;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(filePath: string, data: unknown): void {
  ensureDataDir();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = `${resolved}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, resolved);
}

export function getConfig(): HarisVerseConfig {
  const stored = safeReadJson<Partial<HarisVerseConfig> | null>(CONFIG_FILE, null);
  if (!stored) {
    return structuredClone(DEFAULT_HARISVERSE_CONFIG);
  }
  return {
    businessProfile: {
      ...DEFAULT_HARISVERSE_CONFIG.businessProfile,
      ...(stored.businessProfile ?? {}),
    },
    contactDetails: {
      ...DEFAULT_HARISVERSE_CONFIG.contactDetails,
      ...(stored.contactDetails ?? {}),
    },
    languagePreferences: {
      ...DEFAULT_HARISVERSE_CONFIG.languagePreferences,
      ...(stored.languagePreferences ?? {}),
    },
    ctaOptions:
      Array.isArray(stored.ctaOptions) && stored.ctaOptions.length > 0
        ? stored.ctaOptions
        : structuredClone(DEFAULT_HARISVERSE_CONFIG.ctaOptions),
    leadNotificationSettings: {
      ...DEFAULT_HARISVERSE_CONFIG.leadNotificationSettings,
      ...(stored.leadNotificationSettings ?? {}),
    },
    voiceName: stored.voiceName || DEFAULT_HARISVERSE_CONFIG.voiceName,
    aiSystemInstructions:
      typeof stored.aiSystemInstructions === 'string' && stored.aiSystemInstructions.trim()
        ? stored.aiSystemInstructions
        : DEFAULT_HARISVERSE_CONFIG.aiSystemInstructions,
    services:
      Array.isArray(stored.services) && stored.services.length > 0
        ? stored.services
        : structuredClone(DEFAULT_HARISVERSE_CONFIG.services),
  };
}

export function saveConfig(nextConfig: HarisVerseConfig): HarisVerseConfig {
  safeWriteJson(CONFIG_FILE, nextConfig);
  return getConfig();
}

export function createLead(lead: StoredLead): StoredLead {
  const leads = safeReadJson<StoredLead[]>(LEADS_FILE, []);
  const updated = [lead, ...leads];
  safeWriteJson(LEADS_FILE, updated);
  return lead;
}

export function listLeads(): StoredLead[] {
  return safeReadJson<StoredLead[]>(LEADS_FILE, []);
}

export function updateLeadStatus(id: string, status: LeadStatus): StoredLead | null {
  const leads = safeReadJson<StoredLead[]>(LEADS_FILE, []);
  const idx = leads.findIndex((item) => item.id === id);
  if (idx === -1) {
    return null;
  }
  leads[idx] = { ...leads[idx], status };
  safeWriteJson(LEADS_FILE, leads);
  return leads[idx];
}

export function hasEnvAdminPasscode(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function isAdminClaimed(): boolean {
  if (hasEnvAdminPasscode()) {
    return true;
  }
  const record = safeReadJson<AdminAuthRecord | null>(ADMIN_FILE, null);
  return Boolean(record && record.hash && record.salt);
}

export function claimAdminPasscode(passcode: string): boolean {
  if (hasEnvAdminPasscode() || isAdminClaimed()) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  const record: AdminAuthRecord = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  safeWriteJson(ADMIN_FILE, record);
  return true;
}

export function verifyAdminPasscode(candidate: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const record = safeReadJson<AdminAuthRecord | null>(ADMIN_FILE, null);
  if (!record || !record.hash || !record.salt) {
    return false;
  }
  const derived = crypto.scryptSync(candidate, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, stored);
}

export function issueAdminToken(): string {
  const payload = JSON.stringify({
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8,
    nonce: crypto.randomBytes(12).toString('hex'),
  });
  const encoded = Buffer.from(payload, 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAdminToken(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) {
      return false;
    }
    const [encoded, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(providedSig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function issueVoiceSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 1000 * 60 * 5;
  const payload = JSON.stringify({
    role: 'voice_session',
    iat: Date.now(),
    exp: expiresAt,
    nonce: crypto.randomBytes(12).toString('hex'),
  });
  const encoded = Buffer.from(payload, 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return { token: `${encoded}.${signature}`, expiresAt };
}

export function verifyVoiceSessionToken(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) {
      return false;
    }
    const [encoded, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(providedSig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return (
      parsed.role === 'voice_session' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

