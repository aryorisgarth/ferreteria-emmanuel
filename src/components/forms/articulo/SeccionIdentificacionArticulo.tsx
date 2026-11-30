"use client";

import { useState } from "react";
import { Tag, Barcode, Sparkles } from "lucide-react";
import type { ProductoVista } from "@/lib/types";

interface SeccionIdentificacionProps {
  articulo?: ProductoVista;
  categorias: string[];
}

export function SeccionIdentificacionArticulo({
  articulo,
  categorias,
}: SeccionIdentificacionProps) {
  const [codigo, setCodigo] = useState(articulo?.codigo ?? "");

  const generarCodigoAuto = () => {
    const prefijo = "ART";
    const num = Math.floor(1000 + Math.random() * 9000);
    setCodigo(`${prefijo}-${num}`);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-md p-4 sm:p-6 shadow-2xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
            <Tag size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Identificación y Catálogo
            </h2>
            <p className="text-[11px] text-slate-500">
              Datos generales para búsqueda y mostrador
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              Código Único *
            </label>
            {!articulo && (
              <button
                type="button"
                onClick={generarCodigoAuto}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer active:scale-95 transition"
              >
                <Sparkles size={11} /> Auto
              </button>
            )}
          </div>
          <input
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 font-mono text-xs font-bold text-slate-900 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            name="codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. HER-101"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Código de Barras (Opcional)
          </label>
          <div className="relative">
            <input
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3 font-mono text-xs text-slate-900 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
              name="codigoBarras"
              defaultValue={articulo?.codigoBarras ?? ""}
              placeholder="7430001234567"
            />
            <Barcode size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Nombre / Descripción Comercial *
          </label>
          <input
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            name="nombre"
            defaultValue={articulo?.nombre}
            placeholder="Ej. Martillo de Uña 16oz Mango Fibra Stanley"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Categoría *
          </label>
          <input
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-semibold text-slate-800 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            name="categoria"
            list="categorias-list"
            defaultValue={articulo?.categoria || "Ferretería General"}
            required
          />
          <datalist id="categorias-list">
            {categorias.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Marca / Fabricante
          </label>
          <input
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-semibold text-slate-800 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            name="marca"
            list="marcas-list"
            defaultValue={articulo?.marca || "Genérica"}
            placeholder="Ej. Truper, Stanley, Amanco..."
          />
          <datalist id="marcas-list">
            {["Truper", "Stanley", "DeWalt", "Makita", "Bosch", "Amanco", "Holcim", "Cemento Canal", "Sur", "Corona", "Sika", "Pretul", "Bellota", "Bticino", "Genérica"].map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>
      </div>
    </div>
  );
}
