import { IsBoolean, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateRouteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  origin: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  destination: string;
}

export class UpdateRouteDto {
  @IsBoolean()
  active: boolean;
}
