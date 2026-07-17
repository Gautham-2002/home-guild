import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { User } from "../auth/entities/user.entity";

import { WorkersController } from "./workers.controller";
import { WorkersService } from "./workers.service";
import { Worker } from "./entities/worker.entity";
import { Category } from "./entities/category.entity";
import { WorkerCategory } from "./entities/worker-category.entity";
import { WorkerPortfolioPhoto } from "./entities/worker-portfolio-photo.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Worker,
      Category,
      WorkerCategory,
      WorkerPortfolioPhoto,
      User,
    ]),
  ],
  controllers: [WorkersController],
  providers: [WorkersService],
  exports: [WorkersService],
})
export class WorkersModule {}
