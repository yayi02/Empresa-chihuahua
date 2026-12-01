import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoutesModule } from './routes/routes.module';
import { TripsModule } from './trips/trips.module';
import { CustomersModule } from './customers/customers.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5432)),
        username: config.get<string>('DB_USER', 'postgres'),
        password: config.get<string>('DB_PASSWORD', 'postgres'),
        database: config.get<string>('DB_NAME', 'chihuahuenos'),
        autoLoadEntities: true,
        // Para un proyecto escolar basta; en producción usar migraciones.
        synchronize: true,
        retryAttempts: 10,
        retryDelay: 3000,
      }),
    }),
    RoutesModule,
    TripsModule,
    CustomersModule,
    SeedModule,
  ],
})
export class AppModule {}
