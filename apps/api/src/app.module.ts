import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { SettingsModule } from './modules/settings/settings.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { FinancialAccountsModule } from './modules/financial-accounts/financial-accounts.module';
import { FinancialCategoriesModule } from './modules/financial-categories/financial-categories.module';
import { FinancialEntriesModule } from './modules/financial-entries/financial-entries.module';
import { FinancialRecurrencesModule } from './modules/financial-recurrences/financial-recurrences.module';
import { AssetsModule } from './modules/assets/assets.module';
import { FamilyMembersModule } from './modules/family-members/family-members.module';
import { AccessRequestsModule } from './modules/access-requests/access-requests.module';
import { validateEnv } from './config/env.validation';
import { RequestContextMiddleware } from './shared/middleware/request-context.middleware';
import { RequestLoggingMiddleware } from './shared/middleware/request-logging.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.getOrThrow<number>('THROTTLE_GLOBAL_TTL_MS'),
          limit: configService.getOrThrow<number>('THROTTLE_GLOBAL_LIMIT'),
        },
      ],
    }),
    PrismaModule,
    AuthModule,
    RolesModule,
    PermissionsModule,
    AuditLogsModule,
    DashboardModule,
    AnalyticsModule,
    SettingsModule,
    UsersModule,
    FinancialAccountsModule,
    FinancialCategoriesModule,
    FinancialRecurrencesModule,
    FinancialEntriesModule,
    AssetsModule,
    FamilyMembersModule,
    AccessRequestsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware, RequestLoggingMiddleware).forRoutes({
      path: '*path',
      method: RequestMethod.ALL,
    });
  }
}
