// config/typed-config.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfigType } from './config.type';

@Injectable()
export class TypedConfigService extends ConfigService<ConfigType, true> {}
