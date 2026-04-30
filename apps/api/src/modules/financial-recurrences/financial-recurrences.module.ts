import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { FinancialAccountsModule } from '../financial-accounts/financial-accounts.module';
import { FinancialCategoriesModule } from '../financial-categories/financial-categories.module';
import { FinancialRecurrencesController } from './financial-recurrences.controller';
import { FinancialRecurrencesService } from './financial-recurrences.service';

@Module({
  imports: [AuditLogsModule, FinancialAccountsModule, FinancialCategoriesModule],
  controllers: [FinancialRecurrencesController],
  providers: [FinancialRecurrencesService],
  exports: [FinancialRecurrencesService],
})
export class FinancialRecurrencesModule {}
