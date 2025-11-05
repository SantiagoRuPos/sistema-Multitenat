import {
    Entity, Column, PrimaryColumn, BeforeInsert,
    ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn
  } from 'typeorm';
  import { randomUUID } from 'crypto';
  import { ClienteTenant } from './cliente.entity';
  import { VentaItemTenant } from './venta_item.entity';
  
  @Entity({ name: 'venta' })
  export class VentaTenant {
    @PrimaryColumn('uuid') id: string;
    @BeforeInsert() setId() { this.id ??= randomUUID(); }
  
    @ManyToOne(() => ClienteTenant, { eager: true, onDelete: 'SET NULL' })
    cliente?: ClienteTenant;
  
    @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 }) total: string;
  
    @OneToMany(() => VentaItemTenant, (i) => i.venta, { cascade: true })
    items: VentaItemTenant[];
  
    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
  }
  