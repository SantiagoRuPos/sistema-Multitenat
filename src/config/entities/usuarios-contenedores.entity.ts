// src/entities/usuarios-contenedores.entity.ts
import {
  Entity, Column, ManyToOne, Unique,
  CreateDateColumn, UpdateDateColumn,
  PrimaryColumn, BeforeInsert
} from 'typeorm';
import { randomUUID } from 'crypto';
import { UsuariosCentral } from './usuarios-central.entity';
import { Empresa } from './Empresa.entity';

@Entity({ name: 'Usuarios_Contenedores' }) // se creará con comillas (nombre exacto)
@Unique(['usuario', 'Empresa'])
export class UsuariosProyectos {
  @PrimaryColumn('uuid')
  id: string;

  @BeforeInsert()
  setId() {
    this.id = this.id ?? randomUUID();
  }

  @ManyToOne(() => UsuariosCentral, (u) => u.vinculos, {
    onDelete: 'CASCADE',
    eager: true,
  })
  usuario: UsuariosCentral;

  @ManyToOne(() => Empresa, (p) => p.usuarios, {
    onDelete: 'CASCADE',
    eager: true,
  })
  Empresa: Empresa;

  // Control fino por usuario en el proyecto
  @Column({ name: 'puede_iniciar_sesion', type: 'boolean', default: true })
  puedeIniciarSesion: boolean;

  @Column({ type: 'varchar', length: 40, default: 'USUARIO' })
  rol: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

