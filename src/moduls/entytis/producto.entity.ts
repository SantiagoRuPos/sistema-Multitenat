import {
    Entity, Column, PrimaryColumn, BeforeInsert,
    CreateDateColumn, UpdateDateColumn
  } from 'typeorm';
  import { randomUUID } from 'crypto';
  
  @Entity({ name: 'producto' })
  export class ProductoTenant {
    @PrimaryColumn('uuid') id: string;
    @BeforeInsert() setId() { this.id ??= randomUUID(); }
  
    @Column({ type: 'varchar', length: 160 }) nombre: string;
    @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 }) precio: string;
  
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
  }
  