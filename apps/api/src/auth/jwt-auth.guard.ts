import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthUser } from './auth.types.js';
import {
  ALLOW_PENDING_PASSWORD_CHANGE_KEY,
  IS_PUBLIC_KEY,
} from './decorators.js';

interface AccessPayload {
  sub: string;
  org: string | null;
  role: AuthUser['role'];
  mcp?: boolean;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];

    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      targets,
    );
    if (isPublic) return true;

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const cookies = request.cookies as Record<string, string | undefined>;
    const token = cookies['fieldos_access'];
    if (!token) throw new UnauthorizedException();

    let payload: AccessPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessPayload>(token);
    } catch {
      throw new UnauthorizedException();
    }

    const user: AuthUser = {
      id: payload.sub,
      organizationId: payload.org,
      role: payload.role,
      mustChangePassword: payload.mcp === true,
    };
    request.user = user;

    if (user.mustChangePassword) {
      const allowed = this.reflector.getAllAndOverride<boolean | undefined>(
        ALLOW_PENDING_PASSWORD_CHANGE_KEY,
        targets,
      );
      if (!allowed) {
        throw new ForbiddenException({
          message: 'You must change your password before continuing',
          code: 'PASSWORD_CHANGE_REQUIRED',
        });
      }
    }
    return true;
  }
}