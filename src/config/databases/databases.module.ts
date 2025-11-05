// src/database/typeorm-central.module.ts
import { Module, Logger } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Client } from 'pg';
import { UsuariosCentral } from '../entities/usuarios-central.entity';      // ajusta la ruta
import { Empresa } from '../entities/Empresa.entity';
import { UsuariosProyectos } from '../entities/usuarios-contenedores.entity';

const logger = new Logger('TypeormCentralModule');

function getDbConfig() {
  return {
    host: process.env.PG_HOST ?? '172.18.0.4', // o 'postgres-Central'
    port: Number(process.env.PG_PORT ?? 5432),
    user: process.env.PG_USER ?? 'santiagoruiz',
    pass: process.env.PG_PASS ?? 'santiaoruiz123',
    db: process.env.CENTRAL_DB_NAME ?? 'tenant_central',
  };
}

async function ensureDatabase() {
  const { host, port, user, pass, db } = getDbConfig();
  logger.log(`Verificando existencia de base de datos "${db}" en ${host}:${port}...`);
  const admin = new Client({ host, port, user, password: pass, database: 'postgres' });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [db]);
    if (rowCount === 0) {
      logger.warn(`⚠️  Base de datos "${db}" no existe. Creándola...`);
      await admin.query(`CREATE DATABASE "${db}" ENCODING 'UTF8' TEMPLATE template1;`);
      logger.log(`Base de datos "${db}" creada con éxito.`);
    } else {
      logger.log(`Base de datos "${db}" ya existe. Continuando...`);
    }
  } finally {
    await admin.end();
  }
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: async () => {
        await ensureDatabase();
        const { host, port, user, pass, db } = getDbConfig();
        logger.log(`Conectando a "${db}" y sincronizando entities (synchronize: true)...`);
        return {
          type: 'postgres' as const,
          host,
          port,
          username: user,
          password: pass,
          database: db,
          entities: [UsuariosCentral, Empresa, UsuariosProyectos],
          synchronize: true,     // ← crea/ajusta tablas según entities
          migrationsRun: false,  // ← sin migraciones
          logging: ['error', 'warn'],
        };
      },
    }),
    TypeOrmModule.forFeature([UsuariosCentral, Empresa, UsuariosProyectos]),
  ],
  exports: [TypeOrmModule],
})
export class TypeormCentralModule {}
