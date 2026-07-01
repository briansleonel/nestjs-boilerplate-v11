import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService) {}

  get port(): number {
    return this.configService.get<number>('PORT') || 3000;
  }

  get databaseUrl(): string {
    return this.configService.get<string>('SUPABASE_URL') || '';
  }

  get databaseKey(): string {
    return this.configService.get<string>('SUPABASE_KEY') || '';
  }

  get csClientUrl(): string {
    return this.configService.get<string>('CS_CLIENT_URL') || '';
  }

  get csN8nUrl(): string {
    return this.configService.get<string>('CS_N8N_URL') || '';
  }

  get csApiGateway(): string {
    return this.configService.get<string>('CS_API_GATEWAY') || '';
  }

  get csDocsUser(): string {
    return this.configService.get<string>('CS_DOCS_USER') || 'cs-admin';
  }

  get csDocsPassword(): string {
    return this.configService.get<string>('CS_DOCS_PASSWORD') || '';
  }
}
