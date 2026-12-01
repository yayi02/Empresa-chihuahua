import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusRoute } from './bus-route.entity';
import { CreateRouteDto } from './dto/route.dto';

@Injectable()
export class RoutesService {
  constructor(
    @InjectRepository(BusRoute) private readonly routes: Repository<BusRoute>,
  ) {}

  findAll(includeInactive = false) {
    return this.routes.find({
      where: includeInactive ? {} : { active: true },
      order: { origin: 'ASC', destination: 'ASC' },
    });
  }

  async findOne(id: string) {
    const route = await this.routes.findOne({ where: { id } });
    if (!route) throw new NotFoundException('Ruta no encontrada');
    return route;
  }

  async create(dto: CreateRouteDto) {
    const origin = dto.origin.trim();
    const destination = dto.destination.trim();
    if (origin.toLowerCase() === destination.toLowerCase()) {
      throw new BadRequestException('Origen y destino no pueden ser iguales');
    }
    const exists = await this.routes
      .createQueryBuilder('r')
      .where('LOWER(r.origin) = LOWER(:origin)', { origin })
      .andWhere('LOWER(r.destination) = LOWER(:destination)', { destination })
      .getExists();
    if (exists) throw new ConflictException('La ruta ya existe');
    return this.routes.save(this.routes.create({ origin, destination }));
  }

  async setActive(id: string, active: boolean) {
    const route = await this.findOne(id);
    route.active = active;
    return this.routes.save(route);
  }
}
