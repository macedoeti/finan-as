import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter';
import { buildValidationException } from './shared/validation/validation-exception.factory';

async function bootstrap() {
  const bootstrapLogger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const appUrl = configService.getOrThrow<string>('APP_URL');
  const logLevel = configService.getOrThrow<'log' | 'error' | 'warn' | 'debug' | 'verbose'>(
    'LOG_LEVEL',
  );
  app.useLogger([logLevel, 'error', 'warn']);

  app.enableCors({
    origin: [appUrl],
    credentials: true,
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: buildValidationException,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('nucon API')
      .setDescription('API da plataforma nucon para gestão financeira pessoal')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
  );

  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  bootstrapLogger.log(`API disponivel em http://localhost:${port}/api`);
  bootstrapLogger.log(`Swagger disponivel em http://localhost:${port}/docs`);
}

void bootstrap();
