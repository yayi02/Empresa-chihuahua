import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import { join } from 'path';
import { Not, Repository } from 'typeorm';
import { Ticket } from '../trips/ticket.entity';
import { uploadDir } from '../common/upload';
import { Customer, IdentityStatus } from './customer.entity';
import { CreateCustomerDto } from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer) private readonly customers: Repository<Customer>,
    @InjectRepository(Ticket) private readonly tickets: Repository<Ticket>,
  ) {}

  /** Registra al cliente o actualiza su nombre si el correo ya existe. */
  async upsert(dto: CreateCustomerDto) {
    const email = dto.email.trim().toLowerCase();
    const name = dto.name.trim();
    const existing = await this.customers.findOne({ where: { email } });
    if (existing) {
      existing.name = name;
      return this.customers.save(existing);
    }
    return this.customers.save(this.customers.create({ name, email }));
  }

  async get(id: string) {
    const customer = await this.customers.findOne({ where: { id } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    return customer;
  }

  listWithIdentity() {
    return this.customers.find({
      where: { identityStatus: Not('NONE' as IdentityStatus) },
      order: { createdAt: 'DESC' },
    });
  }

  async attachIdentity(id: string, file: Express.Multer.File) {
    const customer = await this.get(id);
    if (customer.identityFile) {
      await fs
        .unlink(join(uploadDir(), customer.identityFile))
        .catch(() => undefined);
    }
    customer.identityFile = file.filename;
    customer.identityOriginalName = file.originalname;
    customer.identityStatus = 'PENDING';
    return this.customers.save(customer);
  }

  async setIdentityStatus(id: string, status: 'VERIFIED' | 'REJECTED') {
    const customer = await this.get(id);
    if (!customer.identityFile) {
      throw new NotFoundException('El cliente no ha subido ningún documento');
    }
    customer.identityStatus = status;
    return this.customers.save(customer);
  }

  async ticketsOf(id: string) {
    await this.get(id);
    return this.tickets.find({
      where: { customerId: id },
      order: { createdAt: 'DESC' },
    });
  }
}
