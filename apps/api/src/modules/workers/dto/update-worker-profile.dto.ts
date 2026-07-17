import { ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
  MaxLength,
  IsNumber,
  Min,
  Max,
  IsArray,
  ArrayUnique,
  IsBoolean,
  Matches,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdateWorkerProfileDto {
  @ApiPropertyOptional({ description: "Short bio / intro", maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiPropertyOptional({
    description: "Years of work experience",
    minimum: 0,
    maximum: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  years_experience?: number;

  @ApiPropertyOptional({
    description: "City / locality where the worker operates",
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  city?: string;

  @ApiPropertyOptional({
    description: "Max distance (km) worker is willing to travel",
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  service_radius_km?: number;

  @ApiPropertyOptional({
    description: "Home latitude (WGS-84)",
    minimum: -90,
    maximum: 90,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  home_lat?: number;

  @ApiPropertyOptional({
    description: "Home longitude (WGS-84)",
    minimum: -180,
    maximum: 180,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  home_lng?: number;

  @ApiPropertyOptional({
    description: "Work start time HH:MM (24h)",
    example: "08:00",
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: "available_from must be HH:MM" })
  available_from?: string;

  @ApiPropertyOptional({
    description: "Work end time HH:MM (24h)",
    example: "18:00",
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: "available_to must be HH:MM" })
  available_to?: string;

  @ApiPropertyOptional({
    description: "ISO weekdays (1=Mon … 7=Sun) when available",
    type: [Number],
    example: [1, 2, 3, 4, 5],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  available_days?: number[];

  @ApiPropertyOptional({
    description: "Whether the worker is accepting new jobs",
  })
  @IsOptional()
  @IsBoolean()
  is_available?: boolean;
}
