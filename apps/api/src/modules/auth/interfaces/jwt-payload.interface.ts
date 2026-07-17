import type { UserRole } from "@kaamwala/shared-types";

export interface JwtPayload {
  /** User ID (UUID) */
  sub: string;
  role: UserRole;
  phone: string;
  /** JWT ID — used as Redis key suffix for refresh token revocation */
  jti?: string;
}
