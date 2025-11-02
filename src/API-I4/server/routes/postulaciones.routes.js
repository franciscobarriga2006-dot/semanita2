const express = require('express');
const {
  createPostulacion,
  getMisPostulaciones,
  patchPostulacion,
  deletePostulacion,
  getPostulaciones, // <-- añadido
  getPostulacionesAceptadas,
} = require('../controllers/postulaciones.controller.js');

const router = express.Router();

// NEW: listar postulaciones filtradas por publicacionId
router.get('/postulaciones', getPostulaciones);

router.patch('/postulaciones/:id', patchPostulacion);
router.post('/postulaciones', createPostulacion);
router.get('/mis_postulaciones', getMisPostulaciones);
router.get('/postulaciones', getPostulacionesAceptadas);
router.delete('/postulaciones/:id', deletePostulacion); // <-- agregado

module.exports = router;
