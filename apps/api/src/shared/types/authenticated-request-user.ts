import type { PermissionCode } from '@acme/types';

export interface AuthenticatedRequestUser {
  sub: string;
  email: string;
  name: string;
  permissions: PermissionCode[];
}
