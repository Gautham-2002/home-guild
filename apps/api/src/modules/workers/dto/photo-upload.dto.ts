import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsUUID, IsOptional, IsString, MaxLength } from "class-validator";

export class PhotoUploadRequestDto {
  @ApiProperty({
    description: "Content-Type of the image to be uploaded",
    example: "image/jpeg",
  })
  @IsString()
  content_type!: string;

  @ApiPropertyOptional({ description: "Category this photo demonstrates" })
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({ description: "Caption for the photo", maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  caption?: string;
}

export class PhotoUploadResponseDto {
  @ApiProperty({
    description: "S3 presigned PUT URL — upload the file to this URL directly",
  })
  upload_url!: string;

  @ApiProperty({
    description:
      "S3 key — save this and call PATCH /workers/me/photos to confirm",
  })
  s3_key!: string;

  @ApiProperty({ description: "Presigned URL expires at (ISO 8601 UTC)" })
  expires_at!: string;
}

export class ConfirmPhotoDto {
  @ApiProperty({
    description: "S3 key returned from the presigned URL request",
  })
  @IsString()
  s3_key!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  caption?: string;
}
