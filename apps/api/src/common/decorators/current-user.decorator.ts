import type { ExecutionContext } from "@nestjs/common";
import { createParamDecorator } from "@nestjs/common";

import type { User } from "../../modules/auth/entities/user.entity";

/**
 * Extracts the authenticated user from the request.
 * Use in controller method parameters: @CurrentUser() user: User
 *
 * Requires JwtAuthGuard to be applied to the route.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => {
    const request = ctx.switchToHttp().getRequest<{ user: User }>();
    return request.user;
  },
);
