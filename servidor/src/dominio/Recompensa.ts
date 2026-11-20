/** Premio que se entrega al canjear. Cualquier subclase se canjea igual (Liskov). */
export abstract class Recompensa {
  abstract descripcion(): string;
}
