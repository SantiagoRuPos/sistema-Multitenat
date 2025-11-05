import {
    Entity, Column, PrimaryColumn, BeforeInsert,
    CreateDateColumn, UpdateDateColumn
  } from 'typeorm';
  import { randomUUID } from 'crypto';
  
  @Entity({ name: 'cliente' })
  export class ClienteTenant {
    @PrimaryColumn('uuid') id: string;
    @BeforeInsert() setId() { this.id ??= randomUUID(); }
  
    @Column({ type: 'varchar', length: 120 }) nombre: string;
    @Column({ type: 'varchar', length: 160, nullable: true }) email?: string;
  
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
  }
  