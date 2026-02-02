import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthConfig } from 'src/config/auth.config';
import { TypedConfigService } from '../../config/typed-config.service';
import { UsersService } from '../users.service';
import { User } from '../user.entity';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

// Extend Express Request to include currentUser
export interface AuthenticatedRequest extends Request {
  currentUser: User;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: TypedConfigService,
    private readonly usersService: UsersService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('Unauthorized');
    }

    try {
      const { jwt } = this.configService.get<AuthConfig>('auth');

      const payload = await this.jwtService.verifyAsync<{ sub: string }>(
        token,
        {
          secret: jwt.secret,
        },
      );

      if (!payload.sub) {
        throw new UnauthorizedException('Unauthorized');
      }

      const user = await this.usersService.findOne(payload.sub);

      request.currentUser = user;

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Unauthorized');
      }

      if (error.name === 'JsonWebTokenError') {
        throw new UnauthorizedException('Unauthorized');
      }

      throw new UnauthorizedException('Unauthorized');
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      return undefined;
    }

    const [type, token] = authHeader.split(' ');

    return type === 'Bearer' ? token : undefined;
  }
}
