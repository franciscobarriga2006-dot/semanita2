// controllers/postulaciones.controller.js (CommonJS)
const pool = require('../db');
const ESTADOS = new Set(['aceptada', 'rechazada']);

const isProd = process.env.NODE_ENV === 'production';

// Fuente única de actor
function getActorId(req) {
  const fromCookie = Number(req.cookies?.uid || 0);
  if (fromCookie) return fromCookie;

  if (!isProd) {
    const fromHeader = Number(req.header('x-user-id') || 0);
    if (fromHeader) return fromHeader;
    const fromQuery = Number(req.query.userId || 0);
    if (fromQuery) return fromQuery;
    const fromBody = Number(req.body?.id_postulante || 0);
    if (fromBody) return fromBody;
  }
  return 0;
}

// PATCH /postulaciones/:id
const patchPostulacion = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'id inválido' });

    const actorId = getActorId(req);
    if (isProd && !actorId) return res.status(401).json({ error: 'No autenticado' });

    const body = req.body || {};

    // build dynamic updates: allow estado_postulacion and mensaje (and extendable)
    const updates = [];
    const params = [];

    if (Object.prototype.hasOwnProperty.call(body, 'estado_postulacion')) {
      const nuevoEstado = String(body.estado_postulacion || '').trim();
      if (!ESTADOS.has(nuevoEstado)) {
        return res.status(400).json({ error: "estado_postulacion debe ser 'aceptada' o 'rechazada'" });
      }
      updates.push('`estado_postulacion` = ?');
      params.push(nuevoEstado);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'mensaje')) {
      const mensaje = body.mensaje == null ? '' : String(body.mensaje).trim();
      if (mensaje.length > 2000) return res.status(400).json({ error: 'mensaje demasiado largo' });
      updates.push('`mensaje` = ?');
      params.push(mensaje);
    }

    // add other optional fields here if needed:
    // if (Object.prototype.hasOwnProperty.call(body, 'otra_columna')) { ... }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Nada para actualizar' });
    }

    const [[row]] = await pool.query(
      'SELECT id_postulacion, id_postulante, estado_postulacion FROM `Postulaciones` WHERE id_postulacion = ? LIMIT 1',
      [id]
    );
    if (!row) return res.status(404).json({ error: 'Postulación no encontrada' });

    // (opcional) autorización: solo propietario puede modificar su postulación
    if (Number(row.id_postulante) !== Number(actorId) && isProd) {
      return res.status(403).json({ error: 'No autorizado para modificar esta postulación' });
    }

    // always update fecha to reflect modification
    const sql = `UPDATE \`Postulaciones\` SET ${updates.join(', ')}, \`fecha\` = CURRENT_TIMESTAMP(3) WHERE \`id_postulacion\` = ?`;
    params.push(id);
    await pool.query(sql, params);

    const [[updated]] = await pool.query(
      'SELECT * FROM `Postulaciones` WHERE id_postulacion = ? LIMIT 1',
      [id]
    );

    return res.json(updated);
  } catch (err) {
    console.error('patchPostulacion error:', err);
    return res.status(500).json({ error: 'Error al actualizar postulación' });
  }
};

// POST /postulaciones
const t = (s) => (typeof s === 'string' ? s.trim() : s);

const createPostulacion = async (req, res) => {
  try {
    const actorId = getActorId(req);
    if (!actorId) return res.status(401).json({ error: 'No autenticado' });

    const { id_publicacion, mensaje, estado_postulacion } = req.body || {};
    if (!id_publicacion) {
      return res.status(400).json({ error: 'id_publicacion es obligatorio' });
    }

    const [[pub]] = await pool.query(
      'SELECT id_publicacion FROM `Publicaciones` WHERE id_publicacion = ? LIMIT 1',
      [Number(id_publicacion)]
    );
    if (!pub) return res.status(404).json({ error: 'Publicación no encontrada' });

    const cols = ['id_publicacion', 'id_postulante'];
    const vals = [Number(id_publicacion), Number(actorId)]; // <- usa actorId, ignora body en prod

    if (mensaje !== undefined) { cols.push('mensaje'); vals.push(t(mensaje)); }
    if (estado_postulacion !== undefined) { cols.push('estado_postulacion'); vals.push(t(estado_postulacion)); }

    const placeholders = cols.map(() => '?').join(',');
    const sql = `INSERT INTO \`Postulaciones\` (${cols.map(c => '`'+c+'`').join(',')}) VALUES (${placeholders})`;
    const [result] = await pool.query(sql, vals);

    const [[row]] = await pool.query(
      'SELECT * FROM `Postulaciones` WHERE id_postulacion = ? LIMIT 1',
      [result.insertId]
    );

    return res.status(201).json(row);
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe una postulación para este usuario y publicación' });
    }
    console.error('createPostulacion error:', err);
    return res.status(500).json({ error: 'Error al crear postulación' });
  }
};

// GET /mis_postulaciones
const getMisPostulaciones = async (req, res) => {
  try {
    const userId = getActorId(req);
    if (!userId) return res.status(401).json({ error: 'No autenticado' });

    const limit  = Math.max(1, Math.min(100, Number(req.query.limit || 20)));
    const offset = Math.max(0, Number(req.query.offset || 0));

    const sql = `
      SELECT
        po.*,
        p.titulo AS publicacion_titulo,
        p.estado AS publicacion_estado,
        p.ciudad AS publicacion_ciudad,
        p.region AS publicacion_region
      FROM \`Postulaciones\` po
      JOIN \`Publicaciones\` p ON p.id_publicacion = po.id_publicacion
      WHERE po.id_postulante = ?
      ORDER BY po.fecha DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.query(sql, [userId, limit, offset]);

    return res.json({ items: rows, limit, offset, userId });
  } catch (err) {
    console.error('getMisPostulaciones error:', err);
    return res.status(500).json({ error: 'Error al listar mis postulaciones' });
  }
};

// GET /postulaciones?publicacionId=...
const getPostulaciones = async (req, res) => {
  try {
    const actorId = getActorId(req);
    if (!actorId) return res.status(401).json({ error: 'No autenticado' });

    const publicacionId = Number(req.query.publicacionId || req.params.publicacionId || 0);
    if (!publicacionId) return res.status(400).json({ error: 'publicacionId es obligatorio' });

    // opcional: comprobar existencia y dueño de la publicación
    const [[pub]] = await pool.query(
      'SELECT id_publicacion, id_usuario FROM `Publicaciones` WHERE id_publicacion = ? LIMIT 1',
      [publicacionId]
    );
    if (!pub) return res.status(404).json({ error: 'Publicación no encontrada' });

    // mantener autorización en producción (puedes eliminar si no la quieres)
    if (Number(pub.id_usuario) !== Number(actorId) && isProd) {
      return res.status(403).json({ error: 'No autorizado para ver las postulaciones de esta publicación' });
    }

    const limit  = Math.max(1, Math.min(200, Number(req.query.limit || 50)));
    const offset = Math.max(0, Number(req.query.offset || 0));

    // consulta mínima: solo campos de Postulaciones
    const sql = `
      SELECT
        id_postulacion,
        id_publicacion,
        id_postulante,
        mensaje,
        fecha,
        estado_postulacion
      FROM \`Postulaciones\`
      WHERE id_publicacion = ?
      ORDER BY fecha DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.query(sql, [publicacionId, limit, offset]);

    // devolver array directo (PostulationsCard ya acepta ambas formas)
    return res.json(rows);
  } catch (err) {
    console.error('getPostulaciones error:', err);
    return res.status(500).json({ error: 'Error al obtener postulaciones' });
  }
};

// DELETE /postulaciones/:id
const deletePostulacion = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'id inválido' });

    const actorId = getActorId(req);
    if (!actorId) return res.status(401).json({ error: 'No autenticado' });

    const [[row]] = await pool.query(
      'SELECT id_postulacion, id_postulante FROM Postulaciones WHERE id_postulacion = ? LIMIT 1',
      [id]
    );
    if (!row) return res.status(404).json({ error: 'Postulación no encontrada' });

    // Solo el postulante propietario puede eliminar (en prod se obliga a autenticación)
    if (Number(row.id_postulante) !== Number(actorId)) {
      return res.status(403).json({ error: 'No autorizado para eliminar esta postulación' });
    }

    await pool.query('DELETE FROM Postulaciones WHERE id_postulacion = ?', [id]);

    return res.json({ success: true, id });
  } catch (err) {
    console.error('deletePostulacion error:', err);
    return res.status(500).json({ error: 'Error al eliminar postulación' });
  }
};

// add to exports (preserves existing exports)
const getPostulacionesAceptadas = async (req, res) => {
  try {
    const userId = getActorId(req);
    if (!userId) return res.status(401).json({ error: 'No autenticado' });

    const limit = Math.max(1, Math.min(100, Number(req.query.limit || 50)));
    const offset = Math.max(0, Number(req.query.offset || 0));

    const sql = `
      SELECT
        base.*,
        CASE
          WHEN base.minutos_para_inicio <= 0 THEN 'Inicia ahora'
          WHEN base.minutos_para_inicio < 60 THEN CONCAT(base.minutos_para_inicio, ' minutos')
          WHEN base.minutos_para_inicio < 1440 THEN CONCAT(FLOOR(base.minutos_para_inicio / 60), ' horas')
          ELSE CONCAT(FLOOR(base.minutos_para_inicio / 1440), ' días')
        END AS falta_para_inicio
      FROM (
        SELECT
          po.id_postulacion,
          po.id_publicacion,
          po.id_postulante,
          po.mensaje,
          po.estado_postulacion,
          po.fecha AS fecha_postulacion,
          p.titulo AS publicacion_titulo,
          p.descripcion AS publicacion_descripcion,
          p.direccion AS publicacion_direccion,
          p.horario AS publicacion_horario,
          p.tipo AS publicacion_tipo,
          p.monto AS publicacion_monto,
          p.horas AS publicacion_horas,
          p.estado AS publicacion_estado,
          p.ciudad AS publicacion_ciudad,
          p.region AS publicacion_region,
          p.created_at AS publicacion_creada,
          p.fecha_actualizacion AS publicacion_actualizada,
          GREATEST(TIMESTAMPDIFF(MINUTE, NOW(), p.created_at), 0) AS minutos_para_inicio
        FROM \`Postulaciones\` po
        JOIN \`Publicaciones\` p ON p.id_publicacion = po.id_publicacion
        WHERE po.id_postulante = ? AND po.estado_postulacion = 'aceptada'
        ORDER BY p.created_at ASC
        LIMIT ? OFFSET ?
      ) AS base
    `;

    const [rows] = await pool.query(sql, [userId, limit, offset]);

    return res.json({ items: rows, limit, offset, userId });
  } catch (err) {
    console.error('getPostulacionesAceptadas error:', err);
    return res.status(500).json({ error: 'Error al listar postulaciones aceptadas' });
  }
};

module.exports = {
  patchPostulacion,
  createPostulacion,
  getMisPostulaciones,
  deletePostulacion,
  getPostulaciones,
  getPostulacionesAceptadas,
};
