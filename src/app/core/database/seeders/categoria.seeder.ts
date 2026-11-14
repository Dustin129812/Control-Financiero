import type { DataSource } from 'typeorm';

import { TIPO_MOVIMIENTO } from '../../enums/app.enums';
import { Categoria } from '../entities/categoria.entity';



const CATEGORIAS_INICIALES: Partial<Categoria>[] = [
  {
    codigo: 'ARRIENDO',
    nombre: 'Arriendo',
    icono: 'home',
    color: 'primary',
    tipo: TIPO_MOVIMIENTO.GASTO,
  },
  {
    codigo: 'SERVICIOS_BASICOS',
    nombre: 'Servicios básicos',
    icono: 'zap',
    color: 'warning',
    tipo: TIPO_MOVIMIENTO.GASTO,
  },
  {
    codigo: 'STREAMING',
    nombre: 'Streaming',
    icono: 'tv',
    color: 'tertiary',
    tipo: TIPO_MOVIMIENTO.GASTO,
  },
  {
    codigo: 'ALIMENTACION',
    nombre: 'Alimentación',
    icono: 'utensils',
    color: 'success',
    tipo: TIPO_MOVIMIENTO.GASTO,
  },
  {
    codigo: 'TRANSPORTE',
    nombre: 'Transporte',
    icono: 'car',
    color: 'secondary',
    tipo: TIPO_MOVIMIENTO.GASTO,
  },
  {
    codigo: 'SALARIO',
    nombre: 'Salario',
    icono: 'briefcase-business',
    color: 'success',
    tipo: TIPO_MOVIMIENTO.INGRESO,
  },
  {
    codigo: 'OTROS_INGRESOS',
    nombre: 'Otros ingresos',
    icono: 'wallet',
    color: 'primary',
    tipo: TIPO_MOVIMIENTO.INGRESO,
  },
];

export async function seedCategorias(
  dataSource: DataSource,
): Promise<void> {
  const repository = dataSource.getRepository(Categoria);

  for (const data of CATEGORIAS_INICIALES) {
    const existe = await repository.findOneBy({
      codigo: data.codigo!,
    });

    if (existe) {
      continue;
    }

    const categoria = repository.create(data);

    await repository.save(categoria);
  }

  console.log('Categorías iniciales verificadas correctamente.');
}
