const express = require("express");
const router = express.Router();

const businessTripController = require("../controllers/businessTripController");
const {
  createBusinessTripSchema,
  updateBusinessTripSchema,
  filterBusinessTripSchema,
  approveBusinessTripSchema,
  financeAllowanceSchema,
  uploadEvidenceSchema,
  businessTripIdParamSchema,
} = require("../validation/businessTripValidation");
const {
  validateBody,
  validateQuery,
  validateParams,
} = require("../middlewares/validateMiddleware");

router.get("/", businessTripController.findAll);
router.get(
  "/filter",
  validateQuery(filterBusinessTripSchema),
  businessTripController.filter,
);

router.post(
  "/",
  validateBody(createBusinessTripSchema),
  businessTripController.create,
);

router.put(
  "/:id/approve",
  validateParams(businessTripIdParamSchema),
  validateBody(approveBusinessTripSchema),
  businessTripController.approve,
);
router.put(
  "/:id/finance",
  validateParams(businessTripIdParamSchema),
  validateBody(financeAllowanceSchema),
  businessTripController.finance,
);
router.post(
  "/:id/evidence",
  validateParams(businessTripIdParamSchema),
  validateBody(uploadEvidenceSchema),
  businessTripController.uploadEvidence,
);

router.get(
  "/:id/allowances",
  validateParams(businessTripIdParamSchema),
  businessTripController.getAllowances,
);
router.get(
  "/:id/history",
  validateParams(businessTripIdParamSchema),
  businessTripController.getHistory,
);
router.get(
  "/:id/details",
  validateParams(businessTripIdParamSchema),
  businessTripController.getDetails,
);

router.get(
  "/:id",
  validateParams(businessTripIdParamSchema),
  businessTripController.findById,
);
router.put(
  "/:id",
  validateParams(businessTripIdParamSchema),
  validateBody(updateBusinessTripSchema),
  businessTripController.update,
);
router.delete(
  "/:id",
  validateParams(businessTripIdParamSchema),
  businessTripController.remove,
);

module.exports = router;
