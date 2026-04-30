import { Module } from '@nestjs/common';
import { FinancialRecurrencesModule } from '../financial-recurrences/financial-recurrences.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [FinancialRecurrencesModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
