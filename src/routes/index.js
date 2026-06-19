var express = require('express');
var router = express.Router();

const departmentRoute = require('./departmentRoute');
const regionRoute = require('./regionRoute');
const employeeRoute = require('./employeeRoute');
const overtimeRoute = require('./overtimeRoute');
const businessTripRoute = require('./businessTripRoute');

// register semua fitur route ke sub path endpoint
router.use('/departments', departmentRoute);
router.use('/regions/countries', regionRoute);
router.use('/employees/departments', employeeRoute);
router.use('/overtime', overtimeRoute);
router.use('/business-trip', businessTripRoute);
module.exports = router;

/* GET home page. tidak terpakai */
// router.get('/', function(req, res, next) {
//   res.render('index', { title: 'Express' });
// });
