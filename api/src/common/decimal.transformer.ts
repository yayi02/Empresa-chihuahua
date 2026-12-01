import { ValueTransformer } from 'typeorm';

/** Postgres devuelve `numeric` como string; lo convertimos a number. */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value == null ? value : parseFloat(value)),
};
