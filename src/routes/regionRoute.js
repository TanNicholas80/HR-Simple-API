const express = require('express');
const router = express.Router();

const regionController = require('../controllers/regionController');

//import middleware validasi & schema
const { createRegionCountriesSchema } = require('../validation/regionValidation');
const {validateBody} = require('../middlewares/validateMiddleware');

router.get(`/`, regionController.getRegionsWithCountries);
router.post(`/`, validateBody(createRegionCountriesSchema), regionController.createCountries);

module.exports = router;