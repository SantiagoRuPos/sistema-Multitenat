import { Entity, Column, PrimaryColumn, BeforeInsert, ManyToOne } from 'typeorm';
import { randomUUID } from 'crypto';
import { VentaTenant } from './venta.entity';
import { ProductoTenant } from './producto.entity';

@Entity({ name: 'venta_item' })
export class VentaItemTenant {
  @PrimaryColumn('uuid') id: string;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }

  @ManyToOne(() => VentaTenant, (v) => v.items, { onDelete: 'CASCADE' })
  venta: VentaTenant;

  @ManyToOne(() => ProductoTenant, { eager: true, onDelete: 'RESTRICT' })
  producto: ProductoTenant;

  @Column({ type: 'int', default: 1 }) cantidad: number;
  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 }) precioUnit: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 }) subtotal: string;
}
