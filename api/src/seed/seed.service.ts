import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RoutesService } from '../routes/routes.service';
import { TripsService } from '../trips/trips.service';

const DEMO_ROUTES: { origin: string; destination: string; price: number }[] = [
  { origin: 'Oaxaca', destination: 'Puebla', price: 520 },
  { origin: 'Chihuahua', destination: 'Nuevo León', price: 1150 },
  { origin: 'Baja California Norte', destination: 'Baja California Sur', price: 1480 },
  { origin: 'Chihuahua', destination: 'CDMX', price: 1390 },
];

/** Carga las 4 rutas del enunciado y viajes de ejemplo si la BD está vacía. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly routes: RoutesService,
    private readonly trips: TripsService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    if (this.config.get('SEED_DEMO_DATA', 'true') !== 'true') return;
    if ((await this.routes.findAll(true)).length > 0) return;

    for (const demo of DEMO_ROUTES) {
      const route = await this.routes.create(demo);
      for (let day = 1; day <= 7; day++) {
        // 14:00 y 23:00 UTC = 08:00 y 17:00 en Ciudad de México.
        for (const hour of [14, 23]) {
          const departure = new Date();
          departure.setUTCDate(departure.getUTCDate() + day);
          departure.setUTCHours(hour, 0, 0, 0);
          await this.trips.create({
            routeId: route.id,
            departureAt: departure.toISOString(),
            price: demo.price,
          });
        }
      }
    }
    this.logger.log('Datos de ejemplo cargados (4 rutas, 14 viajes por ruta)');
  }
}
