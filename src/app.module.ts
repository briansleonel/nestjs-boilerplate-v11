import { Module } from '@nestjs/common';
import { AppConfigModule } from '@src/config/config.module';
import { ErrorHandlerModule } from '@src/shared/error-handler/error-handler.module';
import { AppConfigService } from '@src/config/application/services/app-config.service';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ErrorFilter } from '@src/shared/error-handler/application/filters/error.filter';
import { ResponseInterceptor } from '@src/shared/error-handler/application/interceptors/response.interceptor';
import { SupabaseModule } from '@briansleonel/supabase-sdk';

@Module({
  imports: [
    AppConfigModule,
    ErrorHandlerModule,
    SupabaseModule.forRootAsync({
      useFactory: (configService: AppConfigService) => ({
        databaseUrl: configService.databaseUrl,
        databaseKey: configService.databaseKey,
        tables: [
          //... Add your tables here with soft delete enabled if needed
        ],
      }),
      inject: [AppConfigService],
    }),
  ],
  controllers: [],
  providers: [
    AppConfigService,
    {
      provide: APP_FILTER,
      useClass: ErrorFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
  ],
  exports: [AppConfigService],
})
export class AppModule {}
