import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Customer } from "../customers/entities/customer.entity";
import { Category } from "../workers/entities/category.entity";
import { User } from "../auth/entities/user.entity";

import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";
import { Job } from "./entities/job.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Job, Customer, Category, User])],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
