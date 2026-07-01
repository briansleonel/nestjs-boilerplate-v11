import { Global, Module } from '@nestjs/common';
import { ErrorHandlerService } from '@src/shared/error-handler/application/services/error-handler.service';

@Global()
@Module({
  imports: [],
  providers: [ErrorHandlerService],
  exports: [ErrorHandlerService],
})
export class ErrorHandlerModule {}
