"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { altaAction, editarArticuloAction } from "@/app/actions";
import { Aviso } from "@/components/documentos/Pieza";
import type { ProductoVista } from "@/lib/types";
import { SeccionIdentificacionArticulo } from "./SeccionIdentificacionArticulo";
import { SeccionInventarioArticulo } from "./SeccionInventarioArticulo";
import { SeccionPreciosRentabilidad } from "./SeccionPreciosRentabilidad";

interface FormularioArticuloIOSProps {
  categorias: string[];
  articulo?: ProductoVista;
  error?: string;
  simbolo?: string;
}

export function FormularioArticuloIOS({
  categorias,
  articulo,
  error,
  simbolo = "C$",
}: FormularioArticuloIOSProps) {
  const [costo, setCosto] = useState<number>(articulo?.costo ?? 0);
  const [precio, setPrecio] = useState<number>(articulo?.precio ?? 0);
  const [stockMinimo, setStockMinimo] = useState<number>(articulo?.stockMinimo ?? 5);
  const [submitting, setSubmitting] = useState(false);

  const modoEdicion = !!articulo;

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-24 lg:pb-6">
      {error && <Aviso tono="rojo">{error}</Aviso>}

      <form
        action={modoEdicion ? editarArticuloAction : altaAction}
        onSubmit={() => setSubmitting(true)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {articulo && <input type="hidden" name="id" value={articulo.id} />}

        {/* Columna Izquierda: Identificación e Inventario */}
        <div className="lg:col-span-7 space-y-5">
          <SeccionIdentificacionArticulo
            articulo={articulo}
            categorias={categorias}
          />

          <SeccionInventarioArticulo
            articulo={articulo}
            stockMinimo={stockMinimo}
            onCambiarStockMinimo={setStockMinimo}
          />
        </div>

        {/* Columna Derecha: Precios y Rentabilidad en tiempo real */}
        <div className="lg:col-span-5 lg:sticky lg:top-4 space-y-5">
          <SeccionPreciosRentabilidad
            costo={costo}
            onCambiarCosto={setCosto}
            precio={precio}
            onCambiarPrecio={setPrecio}
            simbolo={simbolo}
            modoEdicion={modoEdicion}
            submitting={submitting}
          />
        </div>

        {/* Barra Inferior Móvil Fija / Bottom Action Bar Ergonomica */}
        <div className="fixed bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 lg:hidden shadow-lg flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 h-12 rounded-xl bg-brand-yellow hover:bg-yellow-400 text-slate-900 font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-[0.98] transition-all"
          >
            <Save size={18} />
            <span>{submitting ? "Guardando..." : modoEdicion ? "Actualizar Artículo" : "Registrar Artículo"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
