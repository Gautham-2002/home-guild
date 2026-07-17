import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsUUID,
  IsOptional,
  IsNumber,
  Min,
  IsObject,
  ValidateNested,
  IsArray,
} from "class-validator";
import { Type } from "class-transformer";

export class WorkerCategoryItemDto {
  @ApiProperty({ description: "Category UUID" })
  @IsUUID()
  category_id!: string;

  @ApiPropertyOptional({ description: "Hourly rate in INR", minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  hourly_rate?: number;

  @ApiPropertyOptional({
    description:
      "Fixed rates keyed by service name (e.g. { 'fan installation': 350 })",
    type: Object,
  })
  @IsOptional()
  @IsObject()
  fixed_rates?: Record<string, number>;
}

export class UpdateCategoriesDto {
  @ApiProperty({
    type: [WorkerCategoryItemDto],
    description:
      "Full replacement list of skill categories. Sends empty array to remove all.",
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkerCategoryItemDto)
  categories!: WorkerCategoryItemDto[];
}
