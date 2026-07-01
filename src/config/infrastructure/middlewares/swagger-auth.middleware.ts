import { Injectable, NestMiddleware } from '@nestjs/common';
import { AppConfigService } from '@src/config/application/services/app-config.service';
import { Request, Response, NextFunction, RequestHandler } from 'express';
import basicAuth from 'express-basic-auth';

@Injectable()
export class SwaggerAuthMiddleware implements NestMiddleware {
  private readonly authMiddleware: RequestHandler;

  constructor(private configService: AppConfigService) {
    const username = this.configService.csDocsUser;
    const password = this.configService.csDocsPassword;

    this.authMiddleware = basicAuth({
      challenge: true,
      users: {
        [username]: password,
      },
    });
  }

  use(req: Request, res: Response, next: NextFunction) {
    this.authMiddleware(req, res, next);
  }
}
