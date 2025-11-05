import { Injectable } from '@nestjs/common';
import { Empresa } from 'src/config/entities/Empresa.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UsuariosProyectos } from 'src/config/entities/usuarios-contenedores.entity';
import { UsuariosCentral } from 'src/config/entities/usuarios-central.entity';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import { join } from 'path';
import { spawn } from 'child_process';
import * as bcrypt from 'bcrypt';
import { Logger } from '@nestjs/common';
import { RegistrarEmpresaDto } from './DTO/registrar-empresa.dto';
import { ClienteTenant } from '../entytis/cliente.entity';
import { ProductoTenant } from '../entytis/producto.entity';
import { VentaTenant } from '../entytis/venta.entity';
import { VentaItemTenant } from '../entytis/venta_item.entity';
@Injectable()
export class ContenedoresService {
  private readonly logger = new Logger(ContenedoresService.name);
  private composePath = join(process.cwd(), 'docker-compose.yaml');

    constructor(
        @InjectRepository(Empresa) 
        private readonly empresaRepo: Repository<Empresa>,
        @InjectRepository(UsuariosCentral) private readonly userRepo: Repository<UsuariosCentral>,
        @InjectRepository(UsuariosProyectos) private readonly vincRepo: Repository<UsuariosProyectos>,
      ) {}
    

   

    async verificarNit(nitRaw: string) {
        const nit = nitRaw.replace(/[^\d]/g, '').trim();
    
        const empresa = await this.empresaRepo.findOne({
          where: { nit },
          select: {
            id: true,
            slug: true,
            nombre: true,
            nit: true,
            estado: true,
          },
        });
    
        return {
          existe: !!empresa,
          empresa: empresa
            ? {
                id: empresa.id,
                nit: empresa.nit,
                nombre: empresa.nombre,
                slug: empresa.slug,
                estado: empresa.estado,
              }
            : null,
        };
      } 

  // ========= REGISTRAR =========
  private normalizeNit(n: string) {
    return n.replace(/[^\d]/g, '').trim();
  }

  async registrarEmpresa(dto: RegistrarEmpresaDto) {
    const nit = this.normalizeNit(dto.nit);
    const slug = nit;
    const dbName = `BD_${nit}`;
    const adminEmail = dto.adminEmail.trim().toLowerCase();
    const adminUsername = adminEmail.split('@')[0];
    const adminPasswordPlain = dto.adminPassword;
  
    this.logger.log(`[${nit}] Iniciando registro de nueva empresa...`);
  
    // 1) Validar NO exista en DB central
    const existing = await this.empresaRepo.findOne({
      where: { nit },
      select: { id: true, nit: true, slug: true } as any,
    });
    if (existing) {
      this.logger.warn(`[${nit}] Ya existe en DB central`);
      return { conflict: true, message: `La empresa con NIT ${nit} ya existe`, nit, slug: existing.slug };
    }
  
    // 2) Validar NO exista en docker-compose
    const doc: any = yaml.load(fs.readFileSync(this.composePath, 'utf8'));
    doc.services ||= {};
    doc.volumes ||= {};
    const serviceName = `postgres-${nit}`;
    const volumeName = `postgres_data_${nit}`;
  
    if (doc.services[serviceName]) {
      this.logger.warn(`[${nit}] Servicio Docker ya existe (${serviceName})`);
      return { conflict: true, message: `El servicio ${serviceName} ya existe en docker-compose`, nit };
    }
  
    // 3) Registrar empresa central
    const empresa = this.empresaRepo.create({ slug, nombre: dto.nombreEmpresa.trim(), nit });
    await this.empresaRepo.save(empresa);
    this.logger.log(`[${nit}] Empresa registrada en central`);
  
    // 4) Crear/obtener admin
    let admin = await this.userRepo.findOne({ where: { email: adminEmail } });
    if (!admin) {
      const passwordHash = await bcrypt.hash(adminPasswordPlain, 10);
      admin = this.userRepo.create({ email: adminEmail, passwordHash, estado: 'ACTIVO' });
      await this.userRepo.save(admin);
      this.logger.log(`[${nit}] Admin creado (${adminEmail})`);
    } else {
      this.logger.log(`[${nit}] Admin existente vinculado (${adminEmail})`);
    }
  
    // 5) Vincular usuario ↔ empresa
    const vinculo = this.vincRepo.create({
      usuario: admin,
      Empresa: empresa,
      puedeIniciarSesion: true,
      rol: 'ADMIN',
    });
    await this.vincRepo.save(vinculo);
    this.logger.log(`[${nit}] Admin vinculado a empresa`);
  
    // 6) Agregar servicio al docker-compose (solo expose)
    doc.services[serviceName] = {
      image: 'postgres:16-alpine',
      container_name: serviceName,
      environment: {
        POSTGRES_USER: adminUsername,
        POSTGRES_PASSWORD: adminPasswordPlain,
        POSTGRES_DB: dbName,
        TZ: 'America/Bogota',
      },
      expose: ['5432'], // <--- solo EXPOSE
      volumes: [`${volumeName}:/var/lib/postgresql/data`],
      networks: ['website'],
      restart: 'always',
      healthcheck: {
        test: ['CMD-SHELL', 'pg_isready -U $${POSTGRES_USER}'],
        interval: '10s',
        timeout: '5s',
        retries: 5,
      },
    };
    doc.volumes[volumeName] = null;
  
    fs.writeFileSync(this.composePath, yaml.dump(doc, { lineWidth: -1 }), 'utf8');
    this.logger.log(`[${nit}] Servicio Docker agregado (${serviceName})`);
  
    // 7) Levantar contenedor
    await this.composeUp(serviceName);
    this.logger.log(`[${nit}] Contenedor iniciado, esperando HEALTH=healthy...`);
    
    // 8) Esperar health y crear tablas del TENANT por IP de contenedor (sin ports)
    await this.waitContainerHealthy(serviceName);
    
    const containerIP = await this.getContainerIP(serviceName);
    this.logger.log(`[${nit}] Contenedor healthy en ${containerIP}:5432, creando tablas...`);
    
    await this.waitPg(containerIP, 5432, adminUsername, adminPasswordPlain, dbName);
    await this.initTenantSchema({
      host: containerIP,
      port: 5432,
      db: dbName,
      user: adminUsername,
      pass: adminPasswordPlain,
    });
    
    this.logger.log(`[${nit}] Tablas del tenant creadas`);
    this.logger.log(`[${nit}] ✅ Registro COMPLETADO: empresa lista y tenant operativo`);
    return {
      ok: true,
      status: 'COMPLETADO',
      mensaje: `Empresa ${empresa.nombre} (${nit}) registrada y tenant operativo`,
      empresa: {
        id: empresa.id,
        nit: empresa.nit,
        nombre: empresa.nombre,
        slug: empresa.slug,
      },
      admin: {
        email: admin.email,
        rol: vinculo.rol,
      },
      docker: {
        service: serviceName,
        volume: volumeName,
      },
    };
  }
  private waitContainerHealthy(serviceName: string, timeoutMs = 120000): Promise<void> {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const poll = () => {
        const p = spawn('docker', ['inspect', '--format', '{{json .State.Health.Status}}', serviceName]);
        let out = '', err = '';
        p.stdout.on('data', d => out += d.toString());
        p.stderr.on('data', d => err += d.toString());
        p.on('close', code => {
          if (code !== 0) {
            if (Date.now() - start > timeoutMs) return reject(new Error(`inspect failed: ${err}`));
            setTimeout(poll, 2000);
            return;
          }
          const status = (out || '').trim().replace(/^"|"$/g, ''); // healthy|starting|unhealthy
          if (status === 'healthy') return resolve();
          if (Date.now() - start > timeoutMs) return reject(new Error(`Timeout esperando Health=healthy (status=${status})`));
          setTimeout(poll, 2000);
        });
      };
      poll();
    });
  }
  
  // Obtiene la IP del contenedor (en la red bridge, p.ej. "website")
  private getContainerIP(serviceName: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const p = spawn('docker', ['inspect', '--format', '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}', serviceName]);
      let out = '', err = '';
      p.stdout.on('data', d => out += d.toString());
      p.stderr.on('data', d => err += d.toString());
      p.on('close', code => {
        if (code !== 0) return reject(new Error(`inspect IP failed: ${err}`));
        const ip = (out || '').trim();
        if (!ip) return reject(new Error(`No se obtuvo IP para ${serviceName}`));
        resolve(ip);
      });
    });
  }
  private composeUp(serviceName: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const p = spawn('docker', ['compose', 'up', '-d', serviceName]);
      let err = '';
      p.stderr?.on('data', (d) => (err += d.toString()));
      p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`compose up ${serviceName} -> code ${code}\n${err}`))));
    });
  }

  private async waitPg(host: string, port: number, user: string, pass: string, db: string) {
    const { Client } = await import('pg');
    for (let i = 0; i < 30; i++) {
      try {
        const c = new Client({ host, port, user, password: pass, database: db });
        await c.connect(); await c.end();
        return;
      } catch { await new Promise((r) => setTimeout(r, 2000)); }
    }
    throw new Error(`Timeout esperando Postgres del tenant ${host}`);
  }

  private async initTenantSchema(params: { host: string; port: number; db: string; user: string; pass: string }) {
    const ds = new DataSource({
      type: 'postgres',
      host: params.host,
      port: params.port,
      database: params.db,
      username: params.user,
      password: params.pass,
      entities: [ClienteTenant, ProductoTenant, VentaTenant, VentaItemTenant],
      synchronize: true,  // crea/ajusta tablas SOLO en la DB del tenant
      logging: false,
    });
    await ds.initialize();
    try {
      // sin seeding: solo creación de tablas
    } finally {
      await ds.destroy();
    }
  }
}
