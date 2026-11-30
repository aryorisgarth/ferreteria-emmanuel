"use client";

import { Boxes, AlertTriangle, ShieldCheck } from "lucide-react";
import { UNIDADES, etiquetaUnidad, numero } from "@/lib/format";
import type { ProductoVista } from "@/lib/types";

interface SeccionInventarioProps {
  articulo?: ProductoVista;
  stockMinimo: number;
  onCambiarStockMinimo: (val: number) => void;
}

export function SeccionInventarioArticulo({
  articulo,
  stockMinimo,
  onCambiarStockMinimo,
}: SeccionInventarioProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-md p-4 sm:p-6 shadow-2xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
            <Boxes size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Inventario & Control de Stock
            </h2>
            <p className="text-[11px] text-slate-500">
              Unidades de empaque y umbrales de abastecimiento
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Unidad de Medida Oficial *
          </label>
          <select
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            name="unidadMedida"
            defaultValue={articulo?.unidadMedida || "UNIDAD"}
          >
            {UNIDADES.map((u) => (
              <option key={u} value={u}>
                {etiquetaUnidad(u)} ({u})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            {articulo ? "Existencia Actual (Kárdex)" : "Stock Inicial en Bodega *"}
          </label>
          {articulo ? (
            <div>
              <div className="flex h-11 items-center px-3.5 rounded-xl bg-slate-100/80 border border-slate-200 text-slate-800 font-mono text-xs font-bold gap-2">
                <ShieldCheck size={16} className="text-emerald-600" />
                <span>{numero(articulo.stockActual)} {etiquetaUnidad(articulo.unidadMedida)}</span>
              </div>
              <input type="hidden" name="inventarioInicial" value={articulo.inventarioInicial ?? 0} />
            </div>
          ) : (
            <input
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 font-mono text-xs font-bold text-slate-900 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
              name="inventarioInicial"
              inputMode="decimal"
              type="number"
              step="any"
              min="0"
              defaultValue="0"
              required
            />
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              Alerta de Stock Mínimo *
            </label>
            <span className="text-[10px] font-semibold text-amber-600 flex items-center gap-1">
              <AlertTriangle size={11} /> Umbral crítico
            </span>
          </div>
          <input
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 font-mono text-xs font-bold text-slate-900 outline-none transition-all focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            name="stockMinimo"
            type="number"
            min="0"
            value={stockMinimo}
            onChange={(e) => onCambiarStockMinimo(Number(e.target.value) || 0)}
            required
          />
        </div>
      </div>
    </div>
  );
}
