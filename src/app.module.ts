import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeormCentralModule } from './config/databases/databases.module';
import { ContenedoresModule } from './moduls/contenedores/contenedores.module';
import { ProyectosModule } from './moduls/proyectos/proyectos.module';

@Module({
  imports: [TypeormCentralModule, ContenedoresModule, ProyectosModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
