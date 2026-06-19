const express = require("express");
const router = express.Router();

const overtimeController = require("../controllers/overtimeController");
const {
  createOvertimeSchema,
  updateOvertimeSchema,
  approveOvertimeSchema,
  filterOvertimeSchema,
  employeeIdParamSchema,
  overtimeIdParamSchema,
} = require("../validation/overtimeValidation");
const {
  validateBody,
  validateQuery,
  validateParams,
} = require("../middlewares/validateMiddleware");

router.get("/mgr", overtimeController.findAllManager);
router.get(
  "/mgr/filter",
  validateQuery(filterOvertimeSchema),
  overtimeController.filterManager,
);

router.get(
  "/user/:employeeId",
  validateParams(employeeIdParamSchema),
  overtimeController.findAllUser,
);
router.get(
  "/user/:employeeId/filter",
  validateParams(employeeIdParamSchema),
  validateQuery(filterOvertimeSchema),
  overtimeController.filterUser,
);

router.post("/add", validateBody(createOvertimeSchema), overtimeController.create);
router.put(
  "/edit/:id",
  validateParams(overtimeIdParamSchema),
  validateBody(updateOvertimeSchema),
  overtimeController.update,
);
router.delete(
  "/delete/:id",
  validateParams(overtimeIdParamSchema),
  overtimeController.remove,
);
router.put(
  "/:id/approve",
  validateParams(overtimeIdParamSchema),
  validateBody(approveOvertimeSchema),
  overtimeController.approve,
);

module.exports = router;
