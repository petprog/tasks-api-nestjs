import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class FindOneParam {
  @IsNotEmpty()
  @IsString()
  @IsUUID()
  id: string;
}
