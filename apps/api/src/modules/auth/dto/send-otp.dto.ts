import { ApiProperty } from "@nestjs/swagger";
import { IsString, Matches } from "class-validator";

export class SendOtpDto {
  @ApiProperty({
    description:
      "Indian mobile number — accepts 10-digit, 91-prefixed, or +91-prefixed formats",
    example: "+919876543210",
  })
  @IsString()
  @Matches(/^(\+91|91|0)?[6-9]\d{9}$/, {
    message: "phone must be a valid Indian mobile number",
  })
  phone!: string;
}
