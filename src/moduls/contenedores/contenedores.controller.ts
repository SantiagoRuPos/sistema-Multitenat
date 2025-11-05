import { Body, Controller, HttpCode, HttpException, HttpStatus, Post } from '@nestjs/common';
import { ContenedoresService } from './contenedores.service';
import { VerificarNitDto } from './DTO/VerificarNit.dto';
import { RegistrarEmpresaDto } from './DTO/registrar-empresa.dto';

@Controller('contenedores')
export class ContenedoresController {
    constructor(private readonly contenedoresService: ContenedoresService) {}


    @Post('verificar-nit')
    @HttpCode(200) 
    async verificarNit(@Body() dto: VerificarNitDto) {
      return this.contenedoresService.verificarNit(dto.nit);
    }



  @Post('registrar')
  @HttpCode(201)
  async registrar(@Body() dto: RegistrarEmpresaDto) {
    const res = await this.contenedoresService.registrarEmpresa(dto);
    if (res.conflict) {
      throw new HttpException(res, HttpStatus.CONFLICT);
    }
    return res;
  }
}
