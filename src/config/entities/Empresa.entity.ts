// src/entities/empresa.entity.ts
import {
  Entity, Column, Index, OneToMany,
  CreateDateColumn, UpdateDateColumn,
  PrimaryColumn, BeforeInsert
} from 'typeorm';
import { randomUUID } from 'crypto';
import { UsuariosProyectos } from './usuarios-contenedores.entity';

export type EstadoProyecto = 'PRUEBA' | 'ACTIVA' | 'VENCIDA' | 'EXPIRADA' | 'BLOQUEADA';

@Entity({ name: 'Empresa' }) // se creará como tabla "Empresa" (con comillas)
export class Empresa {
  @PrimaryColumn('uuid')
  id: string;

  @BeforeInsert()
  setId() {
    this.id = this.id ?? randomUUID(); // evita depender de uuid-ossp/pgcrypto
  }

  // Nombre del contenedor/slug del tenant (único)
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80 })
  slug: string;

  // Nombre legible del proyecto
  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Index()
  @Column({ type: 'varchar', length: 120 })
  nit: string;

  @Column({ type: 'varchar', length: 10, default: 'PRUEBA' })
  estado: EstadoProyecto;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => UsuariosProyectos, up => up.Empresa)
  usuarios: UsuariosProyectos[];
}
