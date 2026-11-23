/** Puerto: genera identificadores únicos para los agregados y sus movimientos. */
export interface IdGenerator {
  nuevo(): string;
}
