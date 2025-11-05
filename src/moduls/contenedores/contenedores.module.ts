import { Module } from '@nestjs/common';
import { ContenedoresService } from './contenedores.service';
import { ContenedoresController } from './contenedores.controller';
import { Empresa } from 'src/config/entities/Empresa.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosCentral } from 'src/config/entities/usuarios-central.entity';
import { UsuariosProyectos } from 'src/config/entities/usuarios-contenedores.entity';
import { ClienteTenant } from '../entytis/cliente.entity';
import { ProductoTenant } from '../entytis/producto.entity';
import { VentaTenant } from '../entytis/venta.entity';
import { VentaItemTenant } from '../entytis/venta_item.entity';
@Module({
  providers: [ContenedoresService],
  imports: [TypeOrmModule.forFeature([Empresa, UsuariosCentral, UsuariosProyectos, ClienteTenant, ProductoTenant, VentaTenant, VentaItemTenant])],
  controllers: [ContenedoresController]
})
export class ContenedoresModule {}
