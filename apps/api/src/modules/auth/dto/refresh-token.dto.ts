import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class RefreshTokenDto {
  @ApiProperty({
    description: "Refresh token obtained from /auth/otp/verify",
  })
  @IsString()
  refresh_token!: string;
}
