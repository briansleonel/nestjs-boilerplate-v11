import { Injectable, HttpStatus } from '@nestjs/common';
import { AxiosError } from 'axios';
import { get } from 'lodash';
import { RequestException } from '@src/shared/error-handler/application/exceptions/request.exception';

@Injectable()
export class ErrorHandlerService {
  private readonly ERROR_CODE_TO_STATUS_MAP: Record<string, HttpStatus> = {
    ECONNREFUSED: HttpStatus.BAD_GATEWAY,
    ETIMEDOUT: HttpStatus.BAD_GATEWAY,
    ENOTFOUND: HttpStatus.BAD_GATEWAY,
  };

  private readonly ERROR_CODE_TO_MESSAGE_MAP: Record<string, string> = {
    ECONNREFUSED: 'Unable to connect to external service',
    ETIMEDOUT: 'Connection timeout to external service',
    ENOTFOUND: 'External service not found',
  };

  private readonly DEFAULT_ERROR_MESSAGE =
    'Error occurred while processing the request';

  handle(error: any): never {
    const isAxiosError = error instanceof AxiosError;

    if (!isAxiosError) {
      throw error;
    }

    const status = this.extractStatusCode(error);
    const message = this.extractErrorMessage(error);

    throw new RequestException(message, status);
  }

  private extractStatusCode(error: AxiosError): HttpStatus {
    const statusExtractors = [
      () => get(error, 'response.status') as HttpStatus | null,
      () => error.status || null,
      () => this.ERROR_CODE_TO_STATUS_MAP[error.code || ''] || null,
    ];

    return (
      this.firstNonNull(statusExtractors) || HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  private extractErrorMessage(error: AxiosError): string {
    const messageExtractors = [
      () => this.extractMessageFromResponseData(error),
      () => this.extractMessageFromAxiosError(error),
      () => this.extractMessageFromErrorCode(error),
    ];

    return this.firstNonNull(messageExtractors) || this.DEFAULT_ERROR_MESSAGE;
  }

  private extractMessageFromResponseData(error: AxiosError): string | null {
    const responseData = get(error, 'response.data');

    if (!responseData) {
      return null;
    }

    const handlers = {
      string: (data: string) => data,
      object: (data: object) => this.extractMessageFromObjectResponse(data),
    };

    const dataType = typeof responseData as keyof typeof handlers;
    const handler = handlers[dataType];

    return handler?.(responseData as never) || null;
  }

  private extractMessageFromObjectResponse(
    responseData: object,
  ): string | null {
    const nestedMessage = get(responseData, 'message') as unknown;
    const isValidString =
      typeof nestedMessage === 'string' && nestedMessage.trim().length > 0;

    if (isValidString) {
      return nestedMessage as string;
    }

    const hasKeys = Object.keys(responseData).length > 0;
    return hasKeys ? JSON.stringify(responseData) : null;
  }

  private extractMessageFromAxiosError(error: AxiosError): string | null {
    const errorMessage = error.message;
    const isValidMessage =
      errorMessage &&
      typeof errorMessage === 'string' &&
      errorMessage.trim().length > 0;

    return isValidMessage ? errorMessage : null;
  }

  private extractMessageFromErrorCode(error: AxiosError): string | null {
    const errorCode = error.code || '';
    return this.ERROR_CODE_TO_MESSAGE_MAP[errorCode] || null;
  }

  private firstNonNull<T>(extractors: Array<() => T | null>): T | null {
    for (const extractor of extractors) {
      const result = extractor();
      if (result !== null) {
        return result;
      }
    }
    return null;
  }
}
