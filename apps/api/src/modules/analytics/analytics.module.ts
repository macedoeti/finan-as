import { Module } from '@nestjs/common';
import { FinancialRecurrencesModule } from '../financial-recurrences/financial-recurrences.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [FinancialRecurrencesModule],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
