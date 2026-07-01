<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS 11" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/pnpm-package%20manager-F69220?logo=pnpm&logoColor=white" alt="pnpm" />
  <img src="https://img.shields.io/badge/Swagger-OpenAPI-85EA2D?logo=swagger&logoColor=black" alt="Swagger" />
</p>

# NestJS Boilerplate — `cs-jobs-ms`

Boilerplate de microservicio construido con **NestJS 11** y **pnpm**, pensado como punto de partida para nuevos servicios. Trae listo de fábrica:

- 📚 **Documentación Swagger** protegida con Basic Auth.
- 🗄️ **Conexión a base de datos** vía el SDK personalizado [`@briansleonel/supabase-sdk`](https://www.npmjs.com/package/@briansleonel/supabase-sdk).
- 🔄 **Interceptor de respuesta** que normaliza el formato de todas las respuestas.
- 🛡️ **Exception filter** global que unifica el manejo de errores.
- ⚙️ **Servicio de configuración tipado** sobre `@nestjs/config`.
- ✅ **ValidationPipe** global con whitelist y transformación automática.

---

## 🧰 Stack

| Herramienta | Versión |
| --- | --- |
| Node.js | ≥ 18 (recomendado 20+) |
| NestJS | `^11` |
| TypeScript | `^5.7` |
| pnpm | `^9` (gestor de paquetes) |
| Swagger / OpenAPI | `@nestjs/swagger ^11` |
| DB SDK | `@briansleonel/supabase-sdk` |

---

## 🚀 Puesta en marcha

### 1. Instalar dependencias

Este proyecto usa **pnpm** como gestor de paquetes.

```bash
pnpm install
```

> ¿No tienes pnpm? Instálalo con `npm install -g pnpm` o `corepack enable`.

### 2. Configurar variables de entorno

Copia el archivo de ejemplo y completa los valores:

```bash
cp .env.example .env
```

| Variable | Descripción | Por defecto |
| --- | --- | --- |
| `PORT` | Puerto donde escucha el servicio | `3000` |
| `SUPABASE_URL` | URL de la base de datos (usada por el SDK) | — |
| `SUPABASE_KEY` | Key de acceso a la base de datos | — |
| `CS_DOCS_USER` | Usuario para acceder a Swagger (Basic Auth) | `cs-admin` |
| `CS_DOCS_PASSWORD` | Contraseña para acceder a Swagger | — |
| `CS_API_GATEWAY` | URL del API Gateway | — |
| `CS_CLIENT_URL` | URL del cliente | — |
| `CS_N8N_URL` | URL de n8n | — |
| `REDIS_URL_CONNECTION` | Cadena de conexión a Redis | — |

> Los getters expuestos por `AppConfigService` mapean estas variables. Añade nuevas variables allí para mantener el acceso tipado.

### 3. Levantar el servicio

```bash
# desarrollo
pnpm run start

# desarrollo con hot-reload
pnpm run start:dev

# modo debug
pnpm run start:debug

# producción
pnpm run build
pnpm run start:prod
```

Al arrancar verás en consola: `🚀 API started`.

---

## 📚 Documentación (Swagger)

Una vez levantado el servicio, la documentación OpenAPI está disponible en:

```
http://localhost:<PORT>/docs
```

La ruta está **protegida con Basic Auth** mediante `SwaggerAuthMiddleware`. Usa las credenciales definidas en `CS_DOCS_USER` / `CS_DOCS_PASSWORD`.

El documento se configura en [main.ts](src/main.ts) con `DocumentBuilder` e incluye `addBearerAuth()` para probar endpoints autenticados desde la propia UI.

---

## 🗂️ Estructura del proyecto

```
src/
├── main.ts                     # Bootstrap: pipes, body-parser, Swagger, auth de docs
├── app.module.ts               # Módulo raíz: registra filter e interceptor globales y SupabaseModule
├── config/                     # Configuración de la aplicación
│   ├── config.module.ts        # AppConfigModule (@Global) + ConfigModule.forRoot
│   ├── application/services/
│   │   └── app-config.service.ts   # Acceso tipado a variables de entorno
│   └── infrastructure/middlewares/
│       └── swagger-auth.middleware.ts  # Basic Auth para /docs
└── shared/
    └── error-handler/          # Manejo transversal de respuestas y errores
        ├── error-handler.module.ts
        ├── application/
        │   ├── filters/error.filter.ts            # Exception filter global
        │   ├── interceptors/response.interceptor.ts  # Formato de respuesta unificado
        │   ├── services/error-handler.service.ts  # Traduce errores de Axios a HttpException
        │   └── exceptions/request.exception.ts    # HttpException personalizada
        └── domain/interfaces/response.interface.ts  # Contrato IResponse<T>
```

> El proyecto usa el path alias `@src/*` (definido en [tsconfig.json](tsconfig.json)) para imports absolutos desde `src/`.

---

## 🧩 Piezas del boilerplate

### Configuración — `AppConfigModule`

Módulo `@Global` que carga `ConfigModule.forRoot({ isGlobal: true })` y expone `AppConfigService`, un wrapper tipado sobre `@nestjs/config`. En lugar de leer `process.env` disperso por el código, se accede a la configuración con getters:

```ts
constructor(private readonly config: AppConfigService) {}
// ...
this.config.port;         // number
this.config.databaseUrl;  // string
```

### Conexión a base de datos — `SupabaseModule`

En [app.module.ts](src/app.module.ts) se registra `SupabaseModule.forRootAsync(...)` del paquete personalizado `@briansleonel/supabase-sdk`, inyectando `AppConfigService` para obtener `databaseUrl` y `databaseKey`. Declara tus tablas (con soft delete si aplica) en el array `tables`:

```ts
SupabaseModule.forRootAsync({
  useFactory: (config: AppConfigService) => ({
    databaseUrl: config.databaseUrl,
    databaseKey: config.databaseKey,
    tables: [
      // ...añade tus tablas aquí
    ],
  }),
  inject: [AppConfigService],
});
```

### Interceptor de respuesta — `ResponseInterceptor`

Registrado globalmente vía `APP_INTERCEPTOR`. Envuelve toda respuesta exitosa en un contrato uniforme `IResponse<T>`:

```jsonc
// Respuesta simple
{
  "statusCode": 200,
  "data": { /* ... */ }
}

// Respuesta paginada (cuando el handler devuelve { data, pagination })
{
  "statusCode": 200,
  "data": [ /* ... */ ],
  "pagination": { /* ... */ }
}
```

### Exception filter — `ErrorFilter`

Registrado globalmente vía `APP_FILTER`. Captura **todas** las excepciones y responde con un formato consistente, extrayendo el mensaje adecuado (incluidos los arrays de errores de `ValidationPipe`):

```json
{
  "statusCode": 400,
  "message": "email must be an email, name should not be empty"
}
```

### Manejo de errores de servicios externos — `ErrorHandlerService`

Servicio auxiliar (exportado por `ErrorHandlerModule`, también `@Global`) para llamadas HTTP salientes con Axios. Traduce `AxiosError` a una `RequestException` con el status y mensaje correctos (incluyendo códigos de red como `ECONNREFUSED` → `502 Bad Gateway`):

```ts
try {
  await this.http.get('https://external.service/...');
} catch (error) {
  this.errorHandlerService.handle(error); // lanza una HttpException adecuada
}
```

### Validación global

`main.ts` configura un `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted` y `transform` activados. Define tus DTOs con `class-validator` y quedarán validados y saneados automáticamente.

---

## 🧪 Tests

```bash
# unitarios
pnpm run test

# watch
pnpm run test:watch

# e2e
pnpm run test:e2e

# cobertura
pnpm run test:cov
```

---

## 🧹 Calidad de código

```bash
# lint + autofix
pnpm run lint

# formateo con Prettier
pnpm run format
```

---

## 📦 Scripts disponibles

| Script | Descripción |
| --- | --- |
| `pnpm run build` | Compila el proyecto (`nest build`) |
| `pnpm run start` | Arranca el servicio |
| `pnpm run start:dev` | Arranca en modo watch (hot-reload) |
| `pnpm run start:debug` | Arranca en modo debug + watch |
| `pnpm run start:prod` | Ejecuta el build de producción (`node dist/main`) |
| `pnpm run lint` | Linter con autofix |
| `pnpm run format` | Formatea el código con Prettier |
| `pnpm run test` | Tests unitarios |
| `pnpm run test:e2e` | Tests end-to-end |
| `pnpm run test:cov` | Cobertura de tests |

---

## 🏗️ Cómo extender el boilerplate

1. Genera un nuevo recurso con la CLI de Nest:
   ```bash
   pnpm exec nest g resource my-feature
   ```
2. Registra tus tablas en el `SupabaseModule` de [app.module.ts](src/app.module.ts).
3. Añade nuevas variables de entorno en `.env` y expón getters tipados en [app-config.service.ts](src/config/application/services/app-config.service.ts).
4. Define tus DTOs con `class-validator`; el `ValidationPipe` global se encarga del resto.
5. Devuelve datos planos desde tus controladores: el `ResponseInterceptor` los envuelve automáticamente en `IResponse<T>`.

---

## 📄 Licencia

`UNLICENSED` — proyecto privado.
