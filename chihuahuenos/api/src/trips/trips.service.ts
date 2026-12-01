import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Customer } from '../customers/customer.entity';
import { BusRoute } from '../routes/bus-route.entity';
import {
  CreateTripDto,
  MAX_SEATS_PER_HOLDER,
  PurchaseDto,
  SeatsDto,
} from './dto/trip.dto';
import { Seat } from './seat.entity';
import { Ticket } from './ticket.entity';
import { Trip } from './trip.entity';

/** Minutos que un asiento permanece apartado mientras el usuario paga. */
export const HOLD_MINUTES = 5;

export type SeatState = 'AVAILABLE' | 'TAKEN' | 'MINE' | 'SOLD';

@Injectable()
export class TripsService {
  constructor(
    @InjectRepository(Trip) private readonly trips: Repository<Trip>,
    @InjectRepository(Seat) private readonly seats: Repository<Seat>,
    @InjectRepository(BusRoute) private readonly routes: Repository<BusRoute>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  // ---------------------------------------------------------------- consulta

  async list(routeId?: string) {
    const qb = this.trips
      .createQueryBuilder('t')
      .innerJoinAndSelect('t.route', 'r')
      .where('r.active = true')
      .andWhere('t."departureAt" > now()')
      .orderBy('t."departureAt"', 'ASC');
    if (routeId) qb.andWhere('t."routeId" = :routeId', { routeId });

    const trips = await qb.getMany();
    if (!trips.length) return [];

    const counts: { tripId: string; count: string }[] = await this.seats
      .createQueryBuilder('s')
      .select('s."tripId"', 'tripId')
      .addSelect('COUNT(*)', 'count')
      .where('s."tripId" IN (:...ids)', { ids: trips.map((t) => t.id) })
      .andWhere(
        `(s.status = 'AVAILABLE' OR (s.status = 'HELD' AND s."holdExpiresAt" < now()))`,
      )
      .groupBy('s."tripId"')
      .getRawMany();
    const byTrip = new Map(counts.map((c) => [c.tripId, Number(c.count)]));

    return trips.map((t) => ({ ...t, availableSeats: byTrip.get(t.id) ?? 0 }));
  }

  async seatMap(tripId: string, holderId?: string) {
    const trip = await this.getTrip(tripId);
    const seats = await this.seats.find({
      where: { tripId },
      order: { number: 'ASC' },
    });
    const now = Date.now();

    return {
      trip,
      seats: seats.map((s) => {
        let state: SeatState = 'AVAILABLE';
        if (s.status === 'SOLD') state = 'SOLD';
        else if (
          s.status === 'HELD' &&
          s.holdExpiresAt &&
          s.holdExpiresAt.getTime() > now
        ) {
          state = holderId && s.heldBy === holderId ? 'MINE' : 'TAKEN';
        }
        return {
          number: s.number,
          state,
          expiresAt: state === 'MINE' ? s.holdExpiresAt : null,
        };
      }),
    };
  }

  // ---------------------------------------------------------------- creación

  async create(dto: CreateTripDto) {
    const route = await this.routes.findOne({ where: { id: dto.routeId } });
    if (!route) throw new NotFoundException('Ruta no encontrada');
    if (!route.active) throw new BadRequestException('La ruta está inactiva');

    const departureAt = new Date(dto.departureAt);
    if (departureAt.getTime() <= Date.now()) {
      throw new BadRequestException('La salida debe ser en el futuro');
    }

    const totalSeats = dto.totalSeats ?? 40;
    return this.dataSource.transaction(async (m) => {
      const trip = await m.save(
        m.create(Trip, {
          routeId: route.id,
          departureAt,
          price: dto.price,
          totalSeats,
        }),
      );
      await m.insert(
        Seat,
        Array.from({ length: totalSeats }, (_, i) => ({
          tripId: trip.id,
          number: i + 1,
        })),
      );
      return { ...trip, route };
    });
  }

  // ------------------------------------------------------ bloqueo de asientos

  /**
   * Aparta asientos de forma atómica. Un único UPDATE condicional hace que, si
   * dos usuarios piden el mismo asiento a la vez, Postgres serialice las filas y
   * solo uno cumpla la condición. Si no se actualizan todos los asientos pedidos
   * se revierte la transacción y se responde 409.
   */
  async hold(tripId: string, dto: SeatsDto) {
    const trip = await this.getTrip(tripId);
    this.assertNotDeparted(trip);

    return this.dataSource.transaction(async (m) => {
      const alreadyMine = await this.countMine(m, tripId, dto.holderId);
      if (alreadyMine + dto.seatNumbers.length > MAX_SEATS_PER_HOLDER) {
        throw new BadRequestException(
          `Máximo ${MAX_SEATS_PER_HOLDER} asientos por compra`,
        );
      }

      const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000);
      const result = await m
        .createQueryBuilder()
        .update(Seat)
        .set({ status: 'HELD', heldBy: dto.holderId, holdExpiresAt: expiresAt })
        .where('"tripId" = :tripId', { tripId })
        .andWhere('"number" IN (:...numbers)', { numbers: dto.seatNumbers })
        .andWhere(
          `(status = 'AVAILABLE'
            OR (status = 'HELD' AND ("holdExpiresAt" < now() OR "heldBy" = :holder)))`,
          { holder: dto.holderId },
        )
        .execute();

      if (result.affected !== dto.seatNumbers.length) {
        // Al lanzar, la transacción hace rollback y no queda ningún asiento apartado.
        throw new ConflictException(
          'Alguno de los asientos ya no está disponible. Elige otro.',
        );
      }

      // Un solo temporizador por usuario y viaje: renueva también sus otros asientos.
      await m
        .createQueryBuilder()
        .update(Seat)
        .set({ holdExpiresAt: expiresAt })
        .where('"tripId" = :tripId', { tripId })
        .andWhere(`status = 'HELD' AND "heldBy" = :holder`, {
          holder: dto.holderId,
        })
        .andWhere('"holdExpiresAt" > now()')
        .execute();

      return { expiresAt, seatNumbers: dto.seatNumbers };
    });
  }

  async release(tripId: string, dto: SeatsDto) {
    const result = await this.seats
      .createQueryBuilder()
      .update(Seat)
      .set({ status: 'AVAILABLE', heldBy: null, holdExpiresAt: null })
      .where('"tripId" = :tripId', { tripId })
      .andWhere('"number" IN (:...numbers)', { numbers: dto.seatNumbers })
      .andWhere(`status = 'HELD' AND "heldBy" = :holder`, {
        holder: dto.holderId,
      })
      .execute();
    return { released: result.affected ?? 0 };
  }

  // ------------------------------------------------------------------ compra

  async purchase(tripId: string, dto: PurchaseDto) {
    const trip = await this.getTrip(tripId);
    this.assertNotDeparted(trip);

    const customer = await this.dataSource
      .getRepository(Customer)
      .findOne({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    const requireVerified =
      this.config.get('REQUIRE_VERIFIED_IDENTITY', 'false') === 'true';
    if (requireVerified && customer.identityStatus !== 'VERIFIED') {
      throw new ForbiddenException(
        'Debes verificar tu identidad antes de comprar boletos',
      );
    }

    return this.dataSource.transaction(async (m) => {
      // Solo se venden asientos que ESTE usuario tiene apartados y vigentes.
      const result = await m
        .createQueryBuilder()
        .update(Seat)
        .set({ status: 'SOLD', heldBy: null, holdExpiresAt: null })
        .where('"tripId" = :tripId', { tripId })
        .andWhere('"number" IN (:...numbers)', { numbers: dto.seatNumbers })
        .andWhere(
          `status = 'HELD' AND "heldBy" = :holder AND "holdExpiresAt" > now()`,
          { holder: dto.holderId },
        )
        .execute();

      if (result.affected !== dto.seatNumbers.length) {
        throw new ConflictException(
          'Tu reservación expiró o los asientos ya no son tuyos. Vuelve a seleccionarlos.',
        );
      }

      const tickets = dto.seatNumbers.map((seatNumber) =>
        m.create(Ticket, {
          code: `CHH-${randomBytes(4).toString('hex').toUpperCase()}`,
          tripId,
          seatNumber,
          customerId: customer.id,
          price: trip.price,
        }),
      );
      const saved = await m.save(tickets);
      return saved.map((t) => ({ ...t, trip }));
    });
  }

  // ----------------------------------------------------------------- helpers

  private async getTrip(id: string) {
    const trip = await this.trips.findOne({ where: { id } });
    if (!trip) throw new NotFoundException('Viaje no encontrado');
    return trip;
  }

  private assertNotDeparted(trip: Trip) {
    if (trip.departureAt.getTime() <= Date.now()) {
      throw new BadRequestException('Este viaje ya salió');
    }
  }

  private countMine(m: EntityManager, tripId: string, holderId: string) {
    return m
      .createQueryBuilder(Seat, 's')
      .where('s."tripId" = :tripId', { tripId })
      .andWhere(`s.status = 'HELD' AND s."heldBy" = :holderId`, { holderId })
      .andWhere('s."holdExpiresAt" > now()')
      .getCount();
  }
}
