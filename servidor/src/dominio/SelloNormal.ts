import { ReglaSellos } from "./ReglaSellos";

export class SelloNormal extends ReglaSellos {
  cantidad(): number {
    return 1;
  }
}
