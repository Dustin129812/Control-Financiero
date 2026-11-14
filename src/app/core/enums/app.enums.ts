export const TIPO_MOVIMIENTO = {
  INGRESO: 'ingreso',
  GASTO: 'gasto',
} as const;

export type TipoMovimiento =
  (typeof TIPO_MOVIMIENTO)[keyof typeof TIPO_MOVIMIENTO];
