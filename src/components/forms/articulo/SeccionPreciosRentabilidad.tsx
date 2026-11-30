"use client";

import { DollarSign, TrendingUp, AlertTriangle, CheckCircle2, Save } from "lucide-react";

interface SeccionPreciosRentabilidadProps {
  costo: number;
  onCambiarCosto: (val: number) => void;
  precio: number;
  onCambiarPrecio: (val: number) => void;
  simbolo?: string;
  modoEdicion?: boolean;
  submitting?: boolean;
}

export function SeccionPreciosRentabilidad({
  costo,
  onCambiarCosto,
  precio,
  onCambiarPrecio,
  simbolo = "C$",
  modoEdicion = false,
  submitting = false,
}: SeccionPreciosRentabilidadProps) {
  const ganancia = Number((precio - costo).toFixed(2));
  const margen = precio > 0 ? Number((((precio - costo) / precio) * 100).toFixed(1)) : 0;

  const esRentable = margen >= 30;
  const esAceptable = margen >= 15 && margen < 30;
  const esPeligro = margen < 15;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <DollarSign size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">3. Precios y Finanzas</h3>
            <p className="text-[11px] text-slate-500">Costo de compra, precio de venta y rentabilidad</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Costo de Compra ({simbolo}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="costo"
              value={costo || ""}
              onChange={(e) => onCambiarCosto(Number(e.target.value) || 0)}
              required
              placeholder="0.00"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold text-sm outline-none focus:border-brand-yellow focus:bg-white transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Precio al Público ({simbolo}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="precio"
              value={precio || ""}
              onChange={(e) => onCambiarPrecio(Number(e.target.value) || 0)}
              required
              placeholder="0.00"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-bold text-sm outline-none focus:border-brand-yellow focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Widget iOS de Rentabilidad en Tiempo Real */}
        <div className="bg-gradient-to-br from-slate-50 to-slate-100/70 rounded-xl p-3.5 border border-slate-200/60 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 flex items-center gap-1.5">
              <TrendingUp size={14} className="text-emerald-600" />
              Proyección de Margen Bruto
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 ${
                esRentable
                  ? "bg-emerald-100 text-emerald-800"
                  : esAceptable
                  ? "bg-amber-100 text-amber-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {esRentable ? (
                <CheckCircle2 size={12} />
              ) : (
                <AlertTriangle size={12} />
              )}
              {esRentable ? "Excelente" : esAceptable ? "Aceptable" : "Margen Bajo"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-white rounded-lg p-2.5 border border-slate-200/60 shadow-2xs">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-600 block">
                Ganancia Neta
              </span>
              <span className={`text-base font-extrabold ${ganancia >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {simbolo} {ganancia.toFixed(2)}
              </span>
            </div>

            <div className="bg-white rounded-lg p-2.5 border border-slate-200/60 shadow-2xs">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-600 block">
                Margen Bruto
              </span>
              <span className={`text-base font-extrabold ${margen >= 15 ? "text-slate-800" : "text-rose-700"}`}>
                {margen}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Botón Desktop/Tablet Principal */}
      <button
        type="submit"
        disabled={submitting}
        className="hidden lg:flex w-full h-12 rounded-xl bg-brand-yellow hover:bg-yellow-400 text-slate-900 font-extrabold text-sm shadow-md hover:shadow-lg transition-all items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
      >
        <Save size={18} />
        <span>{submitting ? "Guardando..." : modoEdicion ? "Actualizar Artículo" : "Registrar Artículo en Catálogo"}</span>
      </button>
    </div>
  );
}
