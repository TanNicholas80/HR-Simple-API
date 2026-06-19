const { z } = require("zod");

const requiredString = (label) =>
  z.string().trim().min(1, `${label} is required.`);

const VALID_MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

// Status yang digunakan pada proses approval overtime oleh manager.
// Status awal ketika employee membuat overtime adalah "Request".
const VALID_OVERTIME_STATUSES = ["approved", "pending", "cancelled", "rejected"];

const overtimeFormSchema = z.object({
  overtimeProject: requiredString("Overtime project").max(
    50,
    "Overtime project max 50 characters.",
  ),
  overtimeDate: requiredString("Overtime date"),
  overtimeStartTime: requiredString("Overtime start time"),
  overtimeEndTime: requiredString("Overtime end time"),
});

const createOvertimeSchema = overtimeFormSchema.extend({
  overtimeEmployee: requiredString("Employee ID"),
});

const updateOvertimeSchema = overtimeFormSchema;

const approveOvertimeSchema = z.object({
  approvedBy: requiredString("Approved by"),
  overtimeNotes: z.string().trim().optional().nullable(),
  overtimeStatus: z.enum(VALID_OVERTIME_STATUSES, {
    message: `Overtime status must be one of: ${VALID_OVERTIME_STATUSES.join(", ")}.`,
  }),
});

const filterOvertimeSchema = z.object({
  periodYear: z.coerce
    .number()
    .int("Period year must be a valid number."),
  periodMonth: requiredString("Period month").refine(
    (value) => VALID_MONTHS.includes(value.toLowerCase()),
    { message: "Period month must be January to December." },
  ),
});

const employeeIdParamSchema = z.object({
  employeeId: requiredString("Employee ID"),
});

const overtimeIdParamSchema = z.object({
  id: requiredString("Overtime ID"),
});

module.exports = {
  createOvertimeSchema,
  updateOvertimeSchema,
  approveOvertimeSchema,
  filterOvertimeSchema,
  employeeIdParamSchema,
  overtimeIdParamSchema,
};
