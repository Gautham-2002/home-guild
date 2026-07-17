import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class InitiateKycResponseDto {
  @ApiProperty({
    description:
      "HyperVerge SDK token — pass to mobile SDK to launch the KYC flow",
  })
  sdk_token!: string;

  @ApiProperty({ description: "KYC request ID for status polling" })
  request_id!: string;
}

export class KycStatusResponseDto {
  @ApiProperty({ description: "KYC request ID" })
  id!: string;

  @ApiProperty({ description: "Current status of the KYC request" })
  status!: string;

  @ApiProperty({ description: "Provider (always 'hyperverge' for now)" })
  provider!: string;

  @ApiProperty()
  created_at!: Date;

  @ApiProperty({ nullable: true })
  completed_at!: Date | null;
}

export class HyperVergeWebhookDto {
  @ApiProperty()
  @IsString()
  transactionId!: string;

  @ApiProperty()
  @IsString()
  status!: string;
}
