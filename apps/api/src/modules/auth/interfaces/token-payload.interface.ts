import type { PermissionCode } from '@acme/types';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
  permissions: PermissionCode[];
}

export interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
}
