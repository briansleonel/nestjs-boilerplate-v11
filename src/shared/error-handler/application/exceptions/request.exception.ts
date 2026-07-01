import { HttpException, HttpStatus } from "@nestjs/common";

export class RequestException extends HttpException {
  constructor(message: string, status: HttpStatus) {
    super(message, status);
  }
}