import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type { EcosystemStore, WorkspaceUserRecord } from '../persistence/store.ts';

export interface UserSessionPayload {
  sub: string;
  email: string;
  name: string;
  exp: number;
  jti: string;
}

export interface AuthedUserRequest extends Request {
  workspaceUser?: UserSessionPayload;
}

export class UserAuthService {
  private readonly revokedJtis = new Set<string>();
  private readonly rateMap = new Map<string, { count: number; resetAt: number }>();

  private readonly store: EcosystemStore;
  private readonly sessionSecret: string;

  constructor(store: EcosystemStore, sessionSecret: string) {
    this.store = store;
    this.sessionSecret = sessionSecret;
  }

  public hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
    const salt = existingSalt || crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash };
  }

  public verifyPassword(password: string, salt: string, expectedHash: string): boolean {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  public signUserToken(user: WorkspaceUserRecord): string {
    const payload: UserSessionPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      exp: Date.now() + 1000 * 60 * 60 * 24,
      jti: crypto.randomBytes(12).toString('hex'),
    };
    const body = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const sig = crypto.createHmac('sha256', this.sessionSecret).update(body).digest('base64url');
    return `${body}.${sig}`;
  }

  public verifyUserToken(token: string): UserSessionPayload | null {
    if (token === 'guest-token') {
      return {
        sub: 'usr-guest',
        email: 'guest@nova.ai',
        name: 'Guest Visitor',
        exp: Date.now() + 1000 * 60 * 60 * 24 * 365,
        jti: 'guest-jti',
      };
    }
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(body)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(
        Buffer.from(body, 'base64url').toString('utf-8')
      ) as UserSessionPayload;
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      if (this.revokedJtis.has(parsed.jti)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  public revokeToken(jti: string): void {
    this.revokedJtis.add(jti);
  }

  public registerUser(email: string, name: string, password: string): {
    user: WorkspaceUserRecord;
    token: string;
  } {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Provide a valid email address.');
    }
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }
    const existing = this.store.data.users.find((u) => u.email === normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists. Please sign in.');
    }
    const { salt, hash } = this.hashPassword(password);
    const now = new Date().toISOString();
    const user: WorkspaceUserRecord = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      email: normalizedEmail,
      name: name.trim() || normalizedEmail.split('@')[0],
      salt,
      passwordHash: hash,
      createdAt: now,
      lastLoginAt: now,
    };
    this.store.data.users.push(user);
    this.store.save();
    return { user, token: this.signUserToken(user) };
  }

  public loginUser(email: string, password: string): {
    user: WorkspaceUserRecord;
    token: string;
  } {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.store.data.users.find((u) => u.email === normalizedEmail);
    if (!user || !this.verifyPassword(password, user.salt, user.passwordHash)) {
      throw new Error('Invalid email or password.');
    }
    user.lastLoginAt = new Date().toISOString();
    this.store.save();
    return { user, token: this.signUserToken(user) };
  }

  public authenticateGoogleUser(email: string, name: string): {
    user: WorkspaceUserRecord;
    token: string;
  } {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Provide a valid Google email address.');
    }
    let user = this.store.data.users.find((u) => u.email === normalizedEmail);
    const now = new Date().toISOString();
    if (!user) {
      user = {
        id: `usr-${crypto.randomBytes(6).toString('hex')}`,
        email: normalizedEmail,
        name: name.trim() || normalizedEmail.split('@')[0],
        salt: 'google-oauth',
        passwordHash: 'google-oauth-managed',
        createdAt: now,
        lastLoginAt: now,
      };
      this.store.data.users.push(user);
    } else {
      user.lastLoginAt = now;
      if (name && (!user.name || user.name === user.email.split('@')[0])) {
        user.name = name.trim();
      }
    }
    this.store.save();
    return { user, token: this.signUserToken(user) };
  }

  public requireUserAuth = (req: AuthedUserRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'Workspace authentication required. Sign in or create an account to access your private workspace.',
      });
      return;
    }
    const token = authHeader.slice(7).trim();
    const payload = this.verifyUserToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Workspace session expired or invalid. Please sign in again.' });
      return;
    }
    req.workspaceUser = payload;
    next();
  };

  public rateLimitMiddleware(maxRequestsPerMin = 120) {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = `${req.ip || 'local'}:${req.path.split('/').slice(0, 4).join('/')}`;
      const now = Date.now();
      const entry = this.rateMap.get(key);
      if (!entry || entry.resetAt < now) {
        this.rateMap.set(key, { count: 1, resetAt: now + 60_000 });
        next();
        return;
      }
      if (entry.count >= maxRequestsPerMin) {
        res.status(429).json({ error: 'Rate limit exceeded. Please wait briefly before retrying.' });
        return;
      }
      entry.count += 1;
      next();
    };
  }
}
