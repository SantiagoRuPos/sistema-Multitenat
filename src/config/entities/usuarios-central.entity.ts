// src/entities/usuarios-central.entity.ts
import {
  Entity, Column, Index, OneToMany,
  CreateDateColumn, UpdateDateColumn,
  PrimaryColumn, BeforeInsert
} from 'typeorm';
import { randomUUID } from 'crypto';
import { UsuariosProyectos } from './usuarios-contenedores.entity';

export type EstadoUsuario = 'ACTIVO' | 'BLOQUEADO' | 'ELIMINADO';

@Entity({ name: 'usuarios_central' }) // se creará tal cual
export class UsuariosCentral {
  @PrimaryColumn('uuid')
  id: string;

  @BeforeInsert()
  setId() {
    this.id = this.id ?? randomUUID();
  }

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 160 })
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 12, default: 'ACTIVO' })
  estado: EstadoUsuario;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => UsuariosProyectos, (up) => up.usuario)
  vinculos: UsuariosProyectos[];
}
