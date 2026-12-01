import { Module } from '@nestjs/common';
import { RoutesModule } from '../routes/routes.module';
import { TripsModule } from '../trips/trips.module';
import { SeedService } from './seed.service';

@Module({
  imports: [RoutesModule, TripsModule],
  providers: [SeedService],
})
export class SeedModule {}
