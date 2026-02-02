import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthConfig } from '../../config/auth.config';
import { TypedConfigService } from '../../config/typed-config.service';

@Injectable()
export class PasswordService {
  constructor(private readonly configService: TypedConfigService) {}

  async hash(password: string): Promise<string> {
    const saltRounds =
      this.configService.get<AuthConfig>('auth').password.saltRounds;

    return bcrypt.hash(password, saltRounds);
  }

  async verify(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
}
