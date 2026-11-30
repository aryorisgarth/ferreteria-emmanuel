import { PageDocument } from "@/components/documentos/Pieza";
import { CentroReportes } from "@/components/reportes/CentroReportes";
import * as api from "@/lib/inventory/api";
import { obtenerConfiguracion } from "@/lib/config";

export const metadata = { title: "Centro de Reportes y Documentos" };

export default async function ReportesPage() {
  const [
    productos,
    categorias,
    marcas,
    config,
    ventasPeriodo,
    ventasProducto,
    ventasCajero,
    ventasMedioPago,
    comprasProveedor,
    devoluciones,
    cuentasPorPagar,
    cuentasPorCobrar,
    cajaTurnos,
    auditoria,
  ] = await Promise.all([
    api.catalogo().catch(() => []),
    api.categorias().catch(() => [
      "Ferretería General",
      "Herramientas",
      "Fontanería",
      "Material Eléctrico",
      "Pinturas y Adhesivos",
      "Construcción",
      "Tornillería y Fijaciones",
    ]),
    api.marcas().catch(() => [
      "Truper",
      "Pretul",
      "Stanley",
      "DeWalt",
      "Makita",
      "Amanco",
      "Holcim",
      "Cemento Canal",
      "Corona",
      "Sika",
      "Genérica",
    ]),
    obtenerConfiguracion().catch(() => ({
      empresa: { nombre: "Ferretería Emmanuel", ruc: "J0310000000000" },
      moneda: { simbolo: "C$" },
      impuesto: { porcentaje: 15 },
    })),
    api.reporteVentasPeriodo().catch(() => ({
      facturas: [], renglones: [],
      resumen: { totalFacturas: 0, totalOperaciones: 0, totalSubtotal: 0, totalVentas: 0, totalCostoVenta: 0, totalCostos: 0, totalUtilidadBruta: 0, utilidadBruta: 0, margenPromedio: 0 },
    })),
    api.reporteVentasProducto().catch(() => ({ productos: [], totalUnidades: 0, totalMonto: 0, totalUtilidad: 0 })),
    api.reporteVentasCajero().catch(() => ({ cajeros: [], totalVentas: 0, totalFacturas: 0 })),
    api.reporteVentasMedioPago().catch(() => ({
      medios: { EFECTIVO: { cantidad: 0, total: 0, porcentaje: 0 }, TRANSFERENCIA: { cantidad: 0, total: 0, porcentaje: 0 }, TARJETA: { cantidad: 0, total: 0, porcentaje: 0 }, CREDITO: { cantidad: 0, total: 0, porcentaje: 0 }, MIXTO: { cantidad: 0, total: 0, porcentaje: 0 } },
      totalGeneral: 0, totalOperaciones: 0,
    })),
    api.reporteComprasProveedor().catch(() => ({ proveedores: [], totalCompradoGlobal: 0, totalSaldoPendienteGlobal: 0 })),
    api.reporteDevoluciones().catch(() => ({ devolucionesClientes: [], devolucionesProveedores: [] })),
    api.reporteCuentasPorPagar().catch(() => ({ cuentas: [], totalSaldoPendiente: 0 })),
    api.reporteCuentasPorCobrar().catch(() => ({ cuentas: [], totalPorCobrar: 0, cantidadCuentas: 0 })),
    api.reporteCajaTurnos().catch(() => ({ turnos: [], totalTurnos: 0 })),
    api.reporteAuditoria().catch(() => []),
  ]);

  return (
    <PageDocument
      seccion="Inteligencia & Auditoría"
      titulo="Centro de Reportes y Documentos Oficiales"
      anchoCompleto={true}
    >
      <CentroReportes
        productos={productos}
        categoriasDisponibles={categorias}
        marcasDisponibles={marcas}
        simbolo={config.moneda.simbolo}
        ventasPeriodo={ventasPeriodo}
        ventasProducto={ventasProducto}
        ventasCajero={ventasCajero}
        ventasMedioPago={ventasMedioPago}
        comprasProveedor={comprasProveedor}
        devoluciones={devoluciones}
        cuentasPorPagar={cuentasPorPagar}
        cuentasPorCobrar={cuentasPorCobrar}
        cajaTurnos={cajaTurnos}
        auditoria={auditoria}
        empresaConfig={config.empresa}
      />
    </PageDocument>
  );
}
