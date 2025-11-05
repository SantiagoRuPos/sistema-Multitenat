import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class VerificarNitDto {
  @IsString()
  @IsNotEmpty()
  // Solo dígitos; si tu NIT puede traer guiones/puntos, los normalizamos en el servicio
  @Matches(/^\d+$/, { message: 'El NIT debe contener solo dígitos' })
  nit!: string;
}
