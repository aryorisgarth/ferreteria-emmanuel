import type { TotalDia } from "@/lib/types";
import type { FiltroReporte } from "@/lib/inventory/engine";
import type { SqlExecutor } from "./client";

export class PostgresReportsService {
  constructor(private executor: SqlExecutor) { }

  async resumen(fechaODias?: string | number) {
    const ahora = new Date();
    const hoyIso = ahora.toISOString().slice(0, 10);
    const fecha = typeof fechaODias === "string" && fechaODias.includes("-") ? fechaODias : hoyIso;
    const prefijoMes = fecha.slice(0, 7);

    // Ventas del día
    const vDiaRes = await this.executor.query(
      `
      SELECT 
        COUNT(id) as "ventasHoy",
        COALESCE(SUM(total), 0)::float as "montoVentasHoy",
        COALESCE(SUM(subtotal), 0)::float as "subtotalHoy",
        COALESCE(SUM(CASE WHEN estado = 'PAGADA' THEN total ELSE 0 END), 0)::float as "cobradoHoy",
        COALESCE(SUM(costo_total_venta), 0)::float as "costoHoy"
      FROM facturas
      WHERE anulada = false AND fecha::date = $1::date;
      `,
      [fecha]
    );

    // Gastos del día
    const gDiaRes = await this.executor.query(
      `SELECT COALESCE(SUM(monto), 0)::float as "gastosHoy" FROM gastos WHERE fecha::date = $1::date;`,
      [fecha]
    );

    // Ventas del mes
    const vMesRes = await this.executor.query(
      `
      SELECT 
        COUNT(id) as "ventasMes",
        COALESCE(SUM(total), 0)::float as "montoVentasMes",
        COALESCE(SUM(subtotal), 0)::float as "subtotalMes",
        COALESCE(SUM(CASE WHEN estado = 'PAGADA' THEN total ELSE 0 END), 0)::float as "cobradoMes",
        COALESCE(SUM(costo_total_venta), 0)::float as "costoMes"
      FROM facturas
      WHERE anulada = false AND to_char(fecha, 'YYYY-MM') = $1;
      `,
      [prefijoMes]
    );

    // Gastos del mes
    const gMesRes = await this.executor.query(
      `SELECT COALESCE(SUM(monto), 0)::float as "gastosMes" FROM gastos WHERE to_char(fecha, 'YYYY-MM') = $1;`,
      [prefijoMes]
    );

    // Cuentas por cobrar (facturas a crédito EMITIDAS no saldadas)
    const cxcRes = await this.executor.query(
      `
      SELECT COALESCE(SUM(total), 0)::float as "porCobrar"
      FROM facturas
      WHERE anulada = false AND forma_pago = 'CREDITO' AND estado = 'EMITIDA';
      `
    );

    // Cuentas por pagar (compras a crédito no anuladas con saldo pendiente)
    const cxpRes = await this.executor.query(
      `
      SELECT COALESCE(SUM(saldo_pendiente), 0)::float as "cuentasPorPagar"
      FROM compras
      WHERE anulada = false AND condicion_pago = 'CREDITO' AND saldo_pendiente > 0.001;
      `
    );

    // Productos
    const prodRes = await this.executor.query(
      `
      SELECT 
        id, codigo, nombre, categoria, stock_actual as "stockActual", stock_minimo as "stockMinimo",
        unidad_medida as "unidadMedida", costo, precio
      FROM productos
      WHERE activo = true;
      `
    );

    // Conteo de entidades
    const countsRes = await this.executor.query(
      `
      SELECT 
        (SELECT COUNT(*) FROM cotizaciones) as "totalCotizaciones",
        (SELECT COUNT(*) FROM facturas) as "totalFacturas",
        (SELECT COUNT(*) FROM clientes WHERE activo = true) as "totalClientes",
        (SELECT COUNT(*) FROM proveedores WHERE activo = true) as "totalProveedores";
      `
    );

    // Conteo solicitudes
    const solRes = await this.executor.query(
      `SELECT estado, COUNT(*)::int as cant FROM solicitudes GROUP BY estado;`
    );

    // Turno activo
    const cajaRes = await this.executor.query(
      `
      SELECT 
        id, numero, usuario, fecha_apertura as "fechaApertura", fecha_cierre as "fechaCierre",
        monto_inicial::float as "montoInicial", monto_final_real::float as "montoFinalReal",
        diferencia::float, total_ventas_efectivo::float as "totalVentasEfectivo",
        total_ventas_transferencia::float as "totalVentasTransferencia",
        total_ventas_tarjeta::float as "totalVentasTarjeta", total_ventas_credito::float as "totalVentasCredito",
        total_ingresos_extra::float as "totalIngresosExtra", total_egresos::float as "totalEgresos",
        estado, notas
      FROM turnos_caja
      WHERE estado = 'ABIERTO'
      ORDER BY fecha_apertura DESC LIMIT 1;
      `
    );

    // Compras recientes
    const cmpRecientesRes = await this.executor.query(
      `
      SELECT id, numero, fecha, proveedor as "proveedorNombre", total, estado_pago as "estadoPago"
      FROM compras
      WHERE anulada = false
      ORDER BY fecha DESC LIMIT 5;
      `
    );

    const vDia = vDiaRes.rows[0] || {};
    const gDia = gDiaRes.rows[0] || {};
    const vMes = vMesRes.rows[0] || {};
    const gMes = gMesRes.rows[0] || {};
    const cxc = cxcRes.rows[0] || {};
    const cxp = cxpRes.rows[0] || {};
    const counts = countsRes.rows[0] || {};

    const productos = prodRes.rows || [];
    let valorInventario = 0;
    let valorInventarioVenta = 0;
    const stockBajo: any[] = [];
    const sinExistencia: any[] = [];

    for (const p of productos) {
      const stock = Math.max(0, p.stockActual || 0);
      valorInventario += stock * (p.costo || 0);
      valorInventarioVenta += stock * (p.precio || 0);
      if (p.stockMinimo !== null && p.stockMinimo !== undefined && p.stockActual <= p.stockMinimo && p.stockActual > 0) {
        stockBajo.push(p);
      }
      if (p.stockActual <= 0) {
        sinExistencia.push(p);
      }
    }

    const ventasHoy = vDia.montoVentasHoy || 0;
    const subtotalDia = vDia.subtotalHoy || 0;
    const cobradoDia = vDia.cobradoHoy || 0;
    const costoHoy = vDia.costoHoy || 0;
    const gastosHoy = gDia.gastosHoy || 0;
    const utilidadBrutaDia = subtotalDia - costoHoy;
    const utilidadNetaDia = utilidadBrutaDia - gastosHoy;

    const ventasMes = vMes.montoVentasMes || 0;
    const subtotalMes = vMes.subtotalMes || 0;
    const cobradoMes = vMes.cobradoMes || 0;
    const costoMes = vMes.costoMes || 0;
    const gastosMes = gMes.gastosMes || 0;
    const utilidadBrutaMes = subtotalMes - costoMes;
    const utilidadNetaMes = utilidadBrutaMes - gastosMes;

    const solConteo = { PENDIENTE_DE_REVISION: 0, APROBADO: 0, ENTREGADO: 0 };
    for (const r of solRes.rows || []) {
      if (r.estado in solConteo) {
        (solConteo as any)[r.estado] = r.cant;
      }
    }

    const turno = cajaRes.rows[0] || null;

    return {
      fecha,
      ventas: ventasHoy,
      ventasDia: ventasHoy,
      ventasHoy,
      subtotalDia,
      cobrado: cobradoDia,
      cobradoDia,
      costoHoy,
      gastosHoy,
      utilidadBrutaDia,
      utilidadNetaDia,
      utilidad: utilidadNetaDia,
      ventasMes,
      subtotalMes,
      cobradoMes,
      costoMes,
      gastosMes,
      utilidadBrutaMes,
      utilidadNetaMes,
      porCobrar: cxc.porCobrar || 0,
      cuentasPorCobrar: cxc.porCobrar || 0,
      cuentasPorPagar: cxp.cuentasPorPagar || 0,
      valorInventario,
      valorInventarioVenta,
      productos: productos.length,
      cotizaciones: parseInt(counts.totalCotizaciones || "0", 10),
      facturas: parseInt(counts.totalFacturas || "0", 10),
      clientes: parseInt(counts.totalClientes || "0", 10),
      proveedores: parseInt(counts.totalProveedores || "0", 10),
      conteos: solConteo,
      stockBajo,
      sinExistencia,
      despachos: [],
      turno,
      comprasRecientes: cmpRecientesRes.rows || [],
    };
  }

  async total(dias: number = 1): Promise<TotalDia[]> {
    const fechaLimite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
    const res = await this.executor.query(
      `
      SELECT 
        p.id as "productoId", p.codigo, p.nombre, p.unidad_medida as "unidadMedida",
        COALESCE(SUM(k.salidas), 0)::float as total,
        ARRAY_AGG(DISTINCT k.destinatario) FILTER (WHERE k.destinatario != '') as destinatarios
      FROM kardex_movimientos k
      JOIN productos p ON p.id = k.producto_id
      WHERE k.fecha >= $1 AND k.tipo = 'SALIDA'
      GROUP BY p.id, p.codigo, p.nombre, p.unidad_medida
      ORDER BY total DESC;
    `,
      [fechaLimite]
    );

    return (res.rows || []).map((r) => ({
      productoId: r.productoId,
      codigo: r.codigo,
      nombre: r.nombre,
      unidadMedida: r.unidadMedida,
      total: r.total || 0,
      destinatarios: r.destinatarios || [],
    }));
  }

  async reporteVentasPeriodo(filtro: FiltroReporte = {}) {
    const conditions: string[] = ["anulada = false"];
    const params: any[] = [];
    let pIdx = 1;

    if (filtro.desde) {
      conditions.push(`fecha >= $${pIdx++}`);
      params.push(filtro.desde);
    }
    if (filtro.hasta) {
      conditions.push(`fecha <= $${pIdx++}`);
      params.push(filtro.hasta);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const res = await this.executor.query(
      `
      SELECT 
        id, numero, cliente, fecha, subtotal::float, descuento::float, iva::float,
        total::float, costo_total_venta::float as "costoTotalVenta", forma_pago as "formaPago",
        creado_por as "creadoPor"
      FROM facturas
      ${where}
      ORDER BY fecha DESC;
    `,
      params
    );

    const facturas = res.rows;
    const renglones = facturas.map((f: any) => {
      const costo = f.costoTotalVenta || 0;
      const subtotal = f.subtotal || 0;
      const total = f.total || 0;
      const utilidadBruta = subtotal - costo;
      const margenPorcentaje = subtotal > 0 ? Math.round((utilidadBruta / subtotal) * 100) : 0;
      return {
        facturaId: f.id,
        numero: f.numero,
        cliente: f.cliente,
        fecha: f.fecha ? f.fecha.toString().slice(0, 10) : "",
        subtotal,
        descuento: f.descuento || 0,
        iva: f.iva || 0,
        total,
        costoVenta: costo,
        utilidadBruta,
        margenPorcentaje,
        formaPago: f.formaPago,
        creadoPor: f.creadoPor || "Cajero",
      };
    });
    const totalSubtotal = renglones.reduce((sum: number, r: any) => sum + r.subtotal, 0);
    const totalCostoVenta = renglones.reduce((sum: number, r: any) => sum + r.costoVenta, 0);
    const totalUtilidadBruta = totalSubtotal - totalCostoVenta;
    const totalVendido = renglones.reduce((sum: number, r: any) => sum + r.total, 0);

    return {
      desde: filtro.desde || "",
      hasta: filtro.hasta || "",
      facturas,
      renglones,
      resumen: {
        totalFacturas: facturas.length,
        totalOperaciones: facturas.length,
        totalSubtotal,
        totalVentas: totalVendido,
        totalCostoVenta,
        totalCostos: totalCostoVenta,
        totalUtilidadBruta,
        utilidadBruta: totalUtilidadBruta,
        margenPromedio: totalSubtotal > 0 ? Math.round((totalUtilidadBruta / totalSubtotal) * 100) : 0,
      },
    };
  }

  async reporteVentasProducto(filtro: FiltroReporte = {}) {
    const conditions: string[] = ["f.anulada = false"];
    const params: any[] = [];
    let pIdx = 1;

    if (filtro.desde) {
      conditions.push(`f.fecha >= $${pIdx++}`);
      params.push(filtro.desde);
    }
    if (filtro.hasta) {
      conditions.push(`f.fecha <= $${pIdx++}`);
      params.push(filtro.hasta);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const res = await this.executor.query(
      `
      SELECT 
        p.id as "productoId", p.codigo, p.nombre, p.categoria,
        COALESCE(SUM(fi.cantidad), 0)::float as "cantidadVendida",
        COALESCE(SUM(fi.cantidad * fi.precio - fi.descuento * fi.cantidad), 0)::float as "montoTotalVendido",
        COALESCE(SUM(fi.cantidad * fi.costo_unitario), 0)::float as "costoTotal",
        COALESCE(SUM(fi.cantidad * (fi.precio - fi.costo_unitario)), 0)::float as "utilidadBruta"
      FROM factura_items fi
      JOIN facturas f ON f.id = fi.factura_id
      JOIN productos p ON p.id = fi.producto_id
      ${where}
      GROUP BY p.id, p.codigo, p.nombre, p.categoria
      ORDER BY "montoTotalVendido" DESC;
    `,
      params
    );

    const productos = res.rows.map((p: any) => {
      const monto = p.montoTotalVendido || 0;
      const costo = p.costoTotal || 0;
      const utilidad = monto - costo;
      const margen = monto > 0 ? Math.round((utilidad / monto) * 100) : 0;
      return {
        productoId: p.productoId,
        codigo: p.codigo,
        nombre: p.nombre,
        categoria: p.categoria,
        unidadesVendidas: p.cantidadVendida || 0,
        cantidadVendida: p.cantidadVendida || 0,
        montoTotalVendido: monto,
        costoTotalHistorico: costo,
        costoTotal: costo,
        utilidadBruta: utilidad,
        margenPorcentaje: margen,
      };
    });

    return {
      desde: filtro.desde || "",
      hasta: filtro.hasta || "",
      productos,
      totalUnidades: productos.reduce((s: number, p: any) => s + p.unidadesVendidas, 0),
      totalMonto: productos.reduce((s: number, p: any) => s + p.montoTotalVendido, 0),
      totalUtilidad: productos.reduce((s: number, p: any) => s + p.utilidadBruta, 0),
    };
  }

  async reporteVentasCajero(filtro: FiltroReporte = {}) {
    const conditions: string[] = ["anulada = false"];
    const params: any[] = [];
    let pIdx = 1;

    if (filtro.desde) {
      conditions.push(`fecha >= $${pIdx++}`);
      params.push(filtro.desde);
    }
    if (filtro.hasta) {
      conditions.push(`fecha <= $${pIdx++}`);
      params.push(filtro.hasta);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const res = await this.executor.query(
      `
      SELECT 
        creado_por as cajero,
        COUNT(id)::int as "cantidadFacturas",
        COALESCE(SUM(total), 0)::float as "totalVendido",
        COALESCE(SUM(CASE WHEN forma_pago = 'EFECTIVO' THEN total ELSE 0 END), 0)::float as efectivo,
        COALESCE(SUM(CASE WHEN forma_pago = 'TRANSFERENCIA' THEN total ELSE 0 END), 0)::float as transferencia,
        COALESCE(SUM(CASE WHEN forma_pago = 'TARJETA' THEN total ELSE 0 END), 0)::float as tarjeta,
        COALESCE(SUM(CASE WHEN forma_pago = 'CREDITO' THEN total ELSE 0 END), 0)::float as credito
      FROM facturas
      ${where}
      GROUP BY creado_por
      ORDER BY "totalVendido" DESC;
    `,
      params
    );

    const cajeros = res.rows.map((c: any) => ({
      cajero: c.cajero || "Cajero",
      cantidadFacturas: c.cantidadFacturas || 0,
      totalVendido: c.totalVendido || 0,
      ticketPromedio: c.cantidadFacturas > 0 ? Math.round((c.totalVendido / c.cantidadFacturas) * 100) / 100 : 0,
      efectivo: c.efectivo || 0,
      transferencia: c.transferencia || 0,
      tarjeta: c.tarjeta || 0,
      credito: c.credito || 0,
    }));

    return {
      cajeros,
      totalVentas: cajeros.reduce((s: number, c: any) => s + c.totalVendido, 0),
      totalFacturas: cajeros.reduce((s: number, c: any) => s + c.cantidadFacturas, 0),
    };
  }

  async reporteVentasMedioPago(filtro: FiltroReporte = {}) {
    const conditions: string[] = ["anulada = false"];
    const params: any[] = [];
    let pIdx = 1;

    if (filtro.desde) {
      conditions.push(`fecha >= $${pIdx++}`);
      params.push(filtro.desde);
    }
    if (filtro.hasta) {
      conditions.push(`fecha <= $${pIdx++}`);
      params.push(filtro.hasta);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const res = await this.executor.query(
      `
      SELECT 
        forma_pago as "formaPago",
        COUNT(id) as "totalOperaciones",
        COALESCE(SUM(total), 0)::float as "montoTotal"
      FROM facturas
      ${where}
      GROUP BY forma_pago
      ORDER BY "montoTotal" DESC;
    `,
      params
    );

    const medios: Record<string, { cantidad: number; total: number; porcentaje: number }> = {
      EFECTIVO: { cantidad: 0, total: 0, porcentaje: 0 },
      TRANSFERENCIA: { cantidad: 0, total: 0, porcentaje: 0 },
      TARJETA: { cantidad: 0, total: 0, porcentaje: 0 },
      CREDITO: { cantidad: 0, total: 0, porcentaje: 0 },
      MIXTO: { cantidad: 0, total: 0, porcentaje: 0 },
    };
    let granTotal = 0;
    for (const r of res.rows) {
      const fp = r.formaPago || "EFECTIVO";
      const total = r.montoTotal || 0;
      const cant = parseInt(r.totalOperaciones || "0", 10);
      if (!medios[fp]) medios[fp] = { cantidad: 0, total: 0, porcentaje: 0 };
      medios[fp].cantidad = cant;
      medios[fp].total = total;
      granTotal += total;
    }
    for (const k of Object.keys(medios)) {
      medios[k].porcentaje = granTotal > 0 ? Math.round((medios[k].total / granTotal) * 100) : 0;
    }

    return {
      medios,
      totalGeneral: granTotal,
      totalOperaciones: res.rows.reduce((s: number, r: any) => s + parseInt(r.totalOperaciones || "0", 10), 0),
    };
  }

  async reporteComprasProveedor(filtro: FiltroReporte = {}) {
    const conditions: string[] = ["anulada = false"];
    const params: any[] = [];
    let pIdx = 1;

    if (filtro.desde) {
      conditions.push(`fecha >= $${pIdx++}`);
      params.push(filtro.desde);
    }
    if (filtro.hasta) {
      conditions.push(`fecha <= $${pIdx++}`);
      params.push(filtro.hasta);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const res = await this.executor.query(
      `
      SELECT 
        proveedor,
        COUNT(id) as "totalCompras",
        COALESCE(SUM(total), 0)::float as "montoTotal",
        COALESCE(SUM(saldo_pendiente), 0)::float as "saldoTotalPendiente"
      FROM compras
      ${where}
      GROUP BY proveedor
      ORDER BY "montoTotal" DESC;
    `,
      params
    );

    const proveedores = res.rows.map((p: any) => ({
      proveedor: p.proveedor || "Proveedor",
      cantidadCompras: parseInt(p.totalCompras || "0", 10),
      totalComprado: p.montoTotal || 0,
      saldoPendiente: p.saldoTotalPendiente || 0,
    }));

    return {
      proveedores,
      totalCompradoGlobal: proveedores.reduce((s: number, p: any) => s + p.totalComprado, 0),
      totalSaldoPendienteGlobal: proveedores.reduce((s: number, p: any) => s + p.saldoPendiente, 0),
    };
  }

  async reporteDevoluciones(filtro: FiltroReporte = {}) {
    return {
      devolucionesClientes: [],
      devolucionesProveedores: [],
    };
  }

  async reporteValoracionInventario() {
    try {
      const res = await this.executor.query(`
        SELECT 
          id, codigo, nombre, categoria, unidad_medida as "unidadMedida",
          stock_actual::float as "stockActual", costo::float, precio::float,
          (stock_actual * costo)::float as "valorCosto",
          (stock_actual * precio)::float as "valorVenta"
        FROM productos
        WHERE activo = true
        ORDER BY "valorCosto" DESC;
      `);

      const articulos = res.rows;
      const valorTotalCosto = articulos.reduce((s: number, a: any) => s + a.valorCosto, 0);
      const valorTotalVenta = articulos.reduce((s: number, a: any) => s + a.valorVenta, 0);

      return {
        articulos,
        resumen: {
          totalArticulos: articulos.length,
          valorTotalCosto,
          valorTotalVenta,
          margenEstimado: valorTotalVenta - valorTotalCosto,
        },
      };
    } catch {
      return { articulos: [], resumen: { totalArticulos: 0, valorTotalCosto: 0, valorTotalVenta: 0, margenEstimado: 0 } };
    }
  }

  async reporteCuentasPorPagar() {
    try {
      const res = await this.executor.query(`
        SELECT 
          id, numero, factura_proveedor as "facturaProveedor", proveedor, fecha,
          dias_credito as "diasCredito", fecha_vencimiento as "fechaVencimiento",
          total::float, saldo_pendiente::float as "saldoPendiente", estado_pago as "estadoPago"
        FROM compras
        WHERE anulada = false AND saldo_pendiente > 0
        ORDER BY fecha_vencimiento ASC NULLS LAST;
      `);

      const cuentas = res.rows.map((c: any) => ({
        ...c,
        compraId: c.id,
        fecha: c.fecha ? c.fecha.toString().slice(0, 10) : "",
        fechaVencimiento: c.fechaVencimiento ? c.fechaVencimiento.toString().slice(0, 10) : "N/A",
        totalAbonado: Math.max(0, (c.total || 0) - (c.saldoPendiente || 0)),
      }));
      const totalSaldoPendiente = cuentas.reduce((s: number, c: any) => s + c.saldoPendiente, 0);

      return { cuentas, totalSaldoPendiente };
    } catch {
      return { cuentas: [], totalSaldoPendiente: 0 };
    }
  }

  async reporteCuentasPorCobrar() {
    try {
      const res = await this.executor.query(`
        SELECT 
          id as "facturaId", numero, cliente, cliente_id as "clienteId",
          fecha, total::float, COALESCE(saldo_pendiente, total)::float as "saldoPendiente",
          creado_por as "creadoPor"
        FROM facturas
        WHERE anulada = false AND forma_pago = 'CREDITO' AND estado = 'EMITIDA'
        ORDER BY fecha DESC;
      `);

      const cuentas = res.rows.map((c: any) => ({
        ...c,
        fecha: c.fecha ? c.fecha.toString().slice(0, 10) : "",
      }));

      return {
        cuentas,
        totalPorCobrar: cuentas.reduce((s: number, c: any) => s + (c.saldoPendiente || c.total || 0), 0),
        cantidadCuentas: cuentas.length,
      };
    } catch {
      return { cuentas: [], totalPorCobrar: 0, cantidadCuentas: 0 };
    }
  }

  async reporteCajaTurnos(filtro: FiltroReporte = {}) {
    try {
      const res = await this.executor.query(`
        SELECT 
          id, numero, usuario, fecha_apertura as "fechaApertura", fecha_cierre as "fechaCierre",
          monto_inicial::float as "montoInicial", monto_final_real::float as "montoRealCierre",
          diferencia::float, total_ventas_efectivo::float as "totalVentasEfectivo",
          total_ventas_transferencia::float as "totalVentasTransferencia",
          total_ventas_tarjeta::float as "totalVentasTarjeta",
          total_ingresos_extra::float as "totalIngresosExtra",
          total_egresos::float as "totalEgresos",
          COALESCE(monto_inicial + total_ventas_efectivo + total_ingresos_extra - total_egresos, 0)::float as "montoEsperado",
          estado
        FROM turnos_caja
        ORDER BY fecha_apertura DESC
        LIMIT 50;
      `);

      const turnos = res.rows.map((t: any) => ({
        ...t,
        fechaApertura: t.fechaApertura ? t.fechaApertura.toString().slice(0, 16).replace("T", " ") : "",
        fechaCierre: t.fechaCierre ? t.fechaCierre.toString().slice(0, 16).replace("T", " ") : null,
      }));

      return {
        turnos,
        totalTurnos: turnos.length,
      };
    } catch {
      return { turnos: [], totalTurnos: 0 };
    }
  }

  async reporteAuditoria(filtro: FiltroReporte = {}) {
    try {
      const res = await this.executor.query(`
        SELECT 
          id, fecha, tipo_movimiento as "tipo", numero_referencia as "referencia",
          usuario_nombre as "responsable", concepto as "descripcion",
          (entradas - salidas)::float as "montoOImpacto"
        FROM kardex_movimientos
        ORDER BY fecha DESC, created_at DESC
        LIMIT 100;
      `);

      return res.rows.map((r: any) => ({
        id: r.id,
        fecha: r.fecha ? r.fecha.toString().slice(0, 10) : "",
        tipo: r.tipo || "MOVIMIENTO",
        referencia: r.referencia || "KARDEX",
        responsable: r.responsable || "Sistema",
        descripcion: r.descripcion || "Movimiento de inventario",
        montoOImpacto: typeof r.montoOImpacto === "number" ? `${r.montoOImpacto > 0 ? "+" : ""}${r.montoOImpacto}` : "Registrado",
      }));
    } catch {
      return [];
    }
  }

  async generarRespaldo() {
    const prods = await this.executor.query("SELECT * FROM productos;");
    const facts = await this.executor.query("SELECT * FROM facturas;");
    const cmps = await this.executor.query("SELECT * FROM compras;");
    const clis = await this.executor.query("SELECT * FROM clientes;");
    const provs = await this.executor.query("SELECT * FROM proveedores;");

    return {
      fecha: new Date().toISOString(),
      sistema: "Ferretería Emmanuel (PostgreSQL Neon)",
      conteos: {
        productos: prods.rows.length,
        facturas: facts.rows.length,
        compras: cmps.rows.length,
        clientes: clis.rows.length,
        proveedores: provs.rows.length,
      },
    };
  }
}
