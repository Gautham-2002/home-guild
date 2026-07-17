import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { User } from "../auth/entities/user.entity";

import { CustomersController } from "./customers.controller";
import { CustomersService } from "./customers.service";
import { Customer } from "./entities/customer.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Customer, User])],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
