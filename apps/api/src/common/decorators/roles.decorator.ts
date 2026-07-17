import { SetMetadata } from "@nestjs/common";
import type { UserRole } from "@kaamwala/shared-types";

export const ROLES_KEY = "roles";

/**
 * Restrict a route to specific user roles.
 * Must be used together with JwtAuthGuard and RolesGuard.
 *
 * @example
 * @UseGuards(JwtAuthGuard, RolesGuard)
 * @Roles(UserRole.ADMIN)
 * @Get('admin-only')
 */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
