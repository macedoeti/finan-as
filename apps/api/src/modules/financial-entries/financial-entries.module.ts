import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { FinancialAccountsModule } from '../financial-accounts/financial-accounts.module';
import { FinancialCategoriesModule } from '../financial-categories/financial-categories.module';
import { FinancialRecurrencesModule } from '../financial-recurrences/financial-recurrences.module';
import { FinancialEntriesController } from './financial-entries.controller';
import { FinancialEntriesService } from './financial-entries.service';

@Module({
  imports: [AuditLogsModule, FinancialAccountsModule, FinancialCategoriesModule, FinancialRecurrencesModule],
  controllers: [FinancialEntriesController],
  providers: [FinancialEntriesService],
})
export class FinancialEntriesModule {}
