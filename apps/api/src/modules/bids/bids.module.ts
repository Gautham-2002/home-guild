import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Job } from "../jobs/entities/job.entity";
import { Worker } from "../workers/entities/worker.entity";
import { JobsModule } from "../jobs/jobs.module";

import { BidsController } from "./bids.controller";
import { BidsService } from "./bids.service";
import { Bid } from "./entities/bid.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Bid, Job, Worker]), JobsModule],
  controllers: [BidsController],
  providers: [BidsService],
  exports: [BidsService],
})
export class BidsModule {}
