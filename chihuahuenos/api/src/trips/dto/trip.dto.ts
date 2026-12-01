import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const MAX_SEATS_PER_HOLDER = 6;

export class CreateTripDto {
  @IsUUID()
  routeId: string;

  @IsISO8601()
  departureAt: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  price: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  totalSeats?: number;
}

export class SeatsDto {
  /** Identificador anónimo generado por el navegador. */
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  holderId: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_SEATS_PER_HOLDER)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  seatNumbers: number[];
}

export class PurchaseDto extends SeatsDto {
  @IsUUID()
  customerId: string;
}
