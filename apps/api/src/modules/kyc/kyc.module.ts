import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Worker } from "../workers/entities/worker.entity";

import { KycController } from "./kyc.controller";
import { KycService } from "./kyc.service";
import { KycRequest } from "./entities/kyc-request.entity";

@Module({
  imports: [TypeOrmModule.forFeature([KycRequest, Worker])],
  controllers: [KycController],
  providers: [KycService],
  exports: [KycService],
})
export class KycModule {}
