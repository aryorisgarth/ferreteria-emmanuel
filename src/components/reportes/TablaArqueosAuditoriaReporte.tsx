"use client";

import { numero } from "@/lib/format";

export function TablaArqueosAuditoriaReporte({
  reporteId,
  cajaTurnos,
  auditoria,
}: {
  reporteId: "arqueo_caja" | "auditoria_trazabilidad";
  cajaTurnos?: any;
  auditoria?: any;
}) {
  if (reporteId === "arqueo_caja") {
    const turnos: any[] = cajaTurnos?.turnos || (Array.isArray(cajaTurnos) ? cajaTurnos : []);
    return (
      <div className="w-full overflow-x-auto print:overflow-visible">
        <table className="tabla-reporte-institucional w-full border-collapse border border-black font-sans text-[10px]">
          <thead>
            <tr className="bg-black text-white text-[10px] font-bold text-center leading-tight">
              <th className="border border-black py-1 px-1">Apertura</th>
              <th className="border border-black py-1 px-1">Cierre</th>
              <th className="border border-black py-1 px-2 text-left">Cajero</th>
              <th className="border border-black py-1 px-1">Fondo Inicial</th>
              <th className="border border-black py-1 px-1">Ventas Efectivo</th>
              <th className="border border-black py-1 px-1">Egresos</th>
              <th className="border border-black py-1 px-1">Esperado</th>
              <th className="border border-black py-1 px-1">Real Contado</th>
              <th className="border border-black py-1 px-1">Diferencia</th>
              <th className="border border-black py-1 px-1">Estado</th>
            </tr>
          </thead>
          <tbody className="bg-transparent text-black text-[10px]">
            {turnos.length === 0 ? (
              <tr><td colSpan={10} className="border border-black py-4 text-center text-slate-500">No hay turnos de caja registrados.</td></tr>
            ) : (
              turnos.map((t: any, idx: number) => (
                <tr key={t.id || idx}>
                  <td className="border border-black py-1 px-1 text-center font-mono">{t.fechaApertura}</td>
                  <td className="border border-black py-1 px-1 text-center font-mono">{t.fechaCierre || "EN CURSO"}</td>
                  <td className="border border-black py-1 px-2 text-left font-bold">{t.usuario}</td>
                  <td className="border border-black py-1 px-1 text-right font-mono">{numero(t.montoInicial || 0)}</td>
                  <td className="border border-black py-1 px-1 text-right font-mono">{numero(t.totalVentasEfectivo || 0)}</td>
                  <td className="border border-black py-1 px-1 text-right font-mono text-rose-700">{numero(t.totalEgresos || 0)}</td>
                  <td className="border border-black py-1 px-1 text-right font-mono font-bold">{numero(t.montoEsperado || 0)}</td>
                  <td className="border border-black py-1 px-1 text-right font-mono">{t.montoRealCierre !== undefined ? numero(t.montoRealCierre) : "—"}</td>
                  <td className={`border border-black py-1 px-1 text-center font-mono font-bold ${(t.diferencia || 0) > 0 ? "text-emerald-700" : (t.diferencia || 0) < 0 ? "text-rose-700" : ""}`}>
                    {t.diferencia !== undefined ? `${t.diferencia > 0 ? "+" : ""}${numero(t.diferencia)}` : "—"}
                  </td>
                  <td className="border border-black py-1 px-1 text-center font-bold">{t.estado}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (reporteId === "auditoria_trazabilidad") {
    const eventos: any[] = Array.isArray(auditoria) ? auditoria : (auditoria?.eventos || []);
    return (
      <div className="w-full overflow-x-auto print:overflow-visible">
        <table className="tabla-reporte-institucional w-full border-collapse border border-black font-sans text-[10px]">
          <thead>
            <tr className="bg-black text-white text-[10px] font-bold text-center leading-tight">
              <th className="border border-black py-1 px-1">Fecha</th>
              <th className="border border-black py-1 px-1">Operación</th>
              <th className="border border-black py-1 px-1">Referencia</th>
              <th className="border border-black py-1 px-1">Responsable</th>
              <th className="border border-black py-1 px-2 text-left">Descripción</th>
              <th className="border border-black py-1 px-2 text-center">Impacto</th>
            </tr>
          </thead>
          <tbody className="bg-transparent text-black text-[10px]">
            {eventos.length === 0 ? (
              <tr><td colSpan={6} className="border border-black py-4 text-center text-slate-500">No hay registros de auditoría disponibles.</td></tr>
            ) : (
              eventos.map((a: any, idx: number) => (
                <tr key={a.id || idx}>
                  <td className="border border-black py-1 px-1 text-center font-mono">{a.fecha || a.creadoEn || ""}</td>
                  <td className="border border-black py-1 px-1 text-center font-bold text-[9px]">{a.tipo || a.modulo || a.accion || "OPERACION"}</td>
                  <td className="border border-black py-1 px-1 text-center font-mono font-bold">{a.referencia || a.entidad || "LOG"}</td>
                  <td className="border border-black py-1 px-1 text-center">{a.responsable || a.usuario || "Sistema"}</td>
                  <td className="border border-black py-1 px-2 text-left">{a.descripcion || a.detalles || "Registro de operación"}</td>
                  <td className="border border-black py-1 px-2 text-center font-mono font-semibold">{a.montoOImpacto || "Registrado"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}
