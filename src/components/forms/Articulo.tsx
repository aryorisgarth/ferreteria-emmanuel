"use client";

import { FormularioArticuloIOS } from "./articulo/FormularioArticuloIOS";

export function FormularioArticulo(props: Parameters<typeof FormularioArticuloIOS>[0]) {
  return <FormularioArticuloIOS {...props} />;
}

export { FormularioArticuloIOS };
export default FormularioArticulo;
