import type { Role } from '../generated/prisma/client.js';

export interface RequestUser {
  id: string;
  roles: Role[];
  branchId: string | null;
  mfaEnabled: boolean;
}

export interface AuthenticatedRequest {
  user?: RequestUser;
  ip?: string;
  method: string;
  route?: { path?: string };
  params: Record<string, string>;
  body?: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
}
