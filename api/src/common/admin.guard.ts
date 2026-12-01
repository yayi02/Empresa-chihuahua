import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Protege endpoints administrativos con el header `x-admin-token`. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const expected = this.config.get<string>('ADMIN_TOKEN', 'admin123');
    if (req.headers['x-admin-token'] !== expected) {
      throw new UnauthorizedException('Token de administrador inválido');
    }
    return true;
  }
}
