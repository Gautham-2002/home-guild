import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsUUID,
  IsOptional,
  MaxLength,
  IsNumber,
  Min,
  IsEnum,
  IsArray,
  IsDateString,
} from "class-validator";
import { Type } from "class-transformer";
import { Urgency, PreferredTime } from "@kaamwala/shared-types";

export class CreateJobDto {
  @ApiProperty({ description: "Service category UUID" })
  @IsUUID()
  category_id!: string;

  @ApiPropertyOptional({
    description: "Short title (optional)",
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiProperty({ description: "Detailed description of the work needed" })
  @IsString()
  @MaxLength(2000)
  description!: string;

  @ApiPropertyOptional({
    description: "S3 keys of reference photos (max 5)",
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photo_keys?: string[];

  @ApiPropertyOptional({ description: "Minimum budget in INR", minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  budget_min?: number;

  @ApiPropertyOptional({ description: "Maximum budget in INR", minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  budget_max?: number;

  @ApiPropertyOptional({ enum: Urgency, default: Urgency.FLEXIBLE })
  @IsOptional()
  @IsEnum(Urgency)
  urgency?: Urgency;

  @ApiProperty({ description: "Full address where work is needed" })
  @IsString()
  @MaxLength(500)
  address_text!: string;

  @ApiPropertyOptional({ description: "Area/locality name", maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  locality?: string;

  @ApiPropertyOptional({ description: "PIN code", maxLength: 10 })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  pincode?: string;

  @ApiProperty({
    description: "Latitude of the job location",
    minimum: -90,
    maximum: 90,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  lat!: number;

  @ApiProperty({
    description: "Longitude of the job location",
    minimum: -180,
    maximum: 180,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  lng!: number;

  @ApiPropertyOptional({ description: "Preferred date (YYYY-MM-DD)" })
  @IsOptional()
  @IsDateString()
  preferred_date?: string;

  @ApiPropertyOptional({ enum: PreferredTime })
  @IsOptional()
  @IsEnum(PreferredTime)
  preferred_time?: PreferredTime;
}
