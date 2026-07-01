import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { isArray } from 'lodash';

@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(error: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const { status, message } = this.getErrorDetails(error);

    response.status(status).json({
      statusCode: status,
      message,
    });
  }

  private getErrorDetails(error: Error): { status: number; message: string } {
    if (error instanceof HttpException) {
      return this.handleHttpException(error);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: error.message || 'Internal Server Error',
    };
  }

  private handleHttpException(error: HttpException): { status: number; message: string } {
    const status = error.getStatus();
    const exceptionResponse = error.getResponse();

    const message = this.extractMessage(exceptionResponse, error.message);

    return { status, message };
  }

  private extractMessage(exceptionResponse: string | object, fallback: string): string {
    if (typeof exceptionResponse !== 'object') {
      return fallback;
    }

    const messages = exceptionResponse['message'];
    
    if (!isArray(messages)) {
      return fallback;
    }

    return messages.join(', ');
  }
}