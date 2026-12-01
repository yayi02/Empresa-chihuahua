import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../common/admin.guard';
import { CreateTripDto, PurchaseDto, SeatsDto } from './dto/trip.dto';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly service: TripsService) {}

  @Get()
  list(@Query('routeId', new ParseUUIDPipe({ optional: true })) routeId?: string) {
    return this.service.list(routeId);
  }

  @Get(':id/seats')
  seats(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('holderId') holderId?: string,
  ) {
    return this.service.seatMap(id, holderId);
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@Body() dto: CreateTripDto) {
    return this.service.create(dto);
  }

  @Post(':id/hold')
  hold(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SeatsDto) {
    return this.service.hold(id, dto);
  }

  @Post(':id/release')
  release(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SeatsDto) {
    return this.service.release(id, dto);
  }

  @Post(':id/purchase')
  purchase(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PurchaseDto) {
    return this.service.purchase(id, dto);
  }
}
