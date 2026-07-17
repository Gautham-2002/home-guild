import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, Length, Matches } from "class-validator";

export class VerifyOtpDto {
  @ApiProperty({
    description: "Indian mobile number",
    example: "+919876543210",
  })
  @IsString()
  @Matches(/^(\+91|91|0)?[6-9]\d{9}$/, {
    message: "phone must be a valid Indian mobile number",
  })
  phone!: string;

  @ApiProperty({
    description: "6-digit OTP received via SMS",
    example: "123456",
  })
  @IsString()
  @Length(6, 6, { message: "OTP must be exactly 6 digits" })
  @Matches(/^\d{6}$/, { message: "OTP must contain only digits" })
  otp!: string;

  @ApiProperty({
    description:
      "Unique device identifier — used for multi-device refresh token management",
    example: "android-uuid-v4",
  })
  @IsString()
  device_id!: string;

  @ApiPropertyOptional({
    description: "Firebase Cloud Messaging token for push notifications",
  })
  @IsOptional()
  @IsString()
  fcm_token?: string;
}
