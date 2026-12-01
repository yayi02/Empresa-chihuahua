import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { Response } from 'express';
import { diskStorage } from 'multer';
import { extname, resolve } from 'path';
import { AdminGuard } from '../common/admin.guard';
import { uploadDir } from '../common/upload';
import { CustomersService } from './customers.service';
import {
  CreateCustomerDto,
  UpdateIdentityStatusDto,
} from './dto/customer.dto';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'application/pdf'];

@Controller('customers')
export class CustomersController {
  constructor(private readonly service: CustomersService) {}

  @Post()
  upsert(@Body() dto: CreateCustomerDto) {
    return this.service.upsert(dto);
  }

  @Get()
  @UseGuards(AdminGuard)
  listWithIdentity() {
    return this.service.listWithIdentity();
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(id);
  }

  @Get(':id/tickets')
  tickets(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.ticketsOf(id);
  }

  /** BONUS: recibe un archivo (INE, pasaporte…) para verificar la identidad. */
  @Post(':id/identity')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDir(),
        filename: (_req, file, cb) =>
          cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME.includes(file.mimetype)) {
          return cb(
            new BadRequestException('Solo se aceptan archivos JPG, PNG o PDF'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  uploadIdentity(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Falta el archivo (campo "file")');
    return this.service.attachIdentity(id, file);
  }

  @Patch(':id/identity')
  @UseGuards(AdminGuard)
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIdentityStatusDto,
  ) {
    return this.service.setIdentityStatus(id, dto.status);
  }

  @Get(':id/identity-file')
  @UseGuards(AdminGuard)
  async identityFile(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const customer = await this.service.get(id);
    if (!customer.identityFile) throw new NotFoundException('Sin documento');
    res.sendFile(resolve(uploadDir(), customer.identityFile));
  }
}
