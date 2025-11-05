import { IsEmail, IsNotEmpty, Matches, MinLength } from 'class-validator';

export class RegistrarEmpresaDto {
  @IsNotEmpty()
  nombreEmpresa!: string;

  @IsNotEmpty()
  @Matches(/^\d+$/, { message: 'El NIT debe contener solo dígitos' })
  nit!: string;

  @IsEmail()
  adminEmail!: string;

  @IsNotEmpty()
  @MinLength(6)
  adminPassword!: string;
}
