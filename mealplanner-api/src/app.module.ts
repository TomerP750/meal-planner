import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { PlannerModule } from './planner/planner.module';

@Module({
  imports: [UsersModule, PlannerModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
