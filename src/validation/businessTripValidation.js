const { z } = require("zod");

const requiredString = (label) =>
  z.string().trim().min(1, `${label} is required.`);

function parseDateOnly(value) {
  const trimmed = String(value).trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

function getTodayDate() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function validateFilterDateRange(data, ctx) {
  const start = parseDateOnly(data.startDate);
  const end = parseDateOnly(data.endDate);

  if (!start) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Start date is invalid.",
      path: ["startDate"],
    });
    return;
  }

  if (!end) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End date is invalid.",
      path: ["endDate"],
    });
    return;
  }

  if (end < start) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End date cannot be earlier than start date.",
      path: ["endDate"],
    });
  }
}

function validateBusinessTripDateRange(data, ctx) {
  validateFilterDateRange(data, ctx);

  const start = parseDateOnly(data.startDate);
  const end = parseDateOnly(data.endDate);
  const today = getTodayDate();

  if (!start || !end) {
    return;
  }

  if (start < today) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Start date cannot be earlier than today.",
      path: ["startDate"],
    });
  }

  if (end < today) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End date cannot be earlier than today.",
      path: ["endDate"],
    });
  }
}

const TRIP_STATUSES = [
  "new_request",
  "approved",
  "processed",
  "cancelled",
  "pending",
  "transfer",
  "completed",
];

const APPROVAL_STATUSES = ["approved", "pending", "cancelled"];

const TEAM_ALLOWANCE_TYPES = ["transport", "daily", "meal"];

const businessTripFormSchema = z
  .object({
  destinationId: z.coerce
    .number()
    .int("Destination ID must be a valid number.")
    .positive("Destination ID must be a positive number."),
  purpose: requiredString("Purpose").max(
    100,
    "Purpose max 100 characters.",
  ),
  startDate: requiredString("Start date"),
  endDate: requiredString("End date"),
  teamEmployeeIds: z
    .array(
      z.coerce
        .number()
        .int("Employee ID must be a valid number.")
        .positive("Employee ID must be a positive number."),
    )
    .min(1, "At least one team member is required."),
  })
  .superRefine(validateBusinessTripDateRange);

const createBusinessTripSchema = businessTripFormSchema.extend({
  actionBy: z.coerce
    .number()
    .int("Action by must be a valid number.")
    .positive("Action by must be a positive number.")
    .optional()
    .nullable(),
});

const updateBusinessTripSchema = businessTripFormSchema;

const filterBusinessTripSchema = z
  .object({
  startDate: requiredString("Start date"),
  endDate: requiredString("End date"),
  businessTripStatus: z.enum(TRIP_STATUSES).optional().nullable(),
  keyword: z.string().trim().optional().nullable(),
  })
  .superRefine(validateFilterDateRange);

const approveBusinessTripSchema = z.object({
  approvedBy: z.coerce
    .number()
    .int("Approved by must be a valid number.")
    .positive("Approved by must be a positive number."),
  businessTripApprovedNotes: z.string().trim().optional().nullable(),
  businessTripStatus: z.enum(APPROVAL_STATUSES, {
    message: `Business trip status must be one of: ${APPROVAL_STATUSES.join(", ")}.`,
  }),
});

const accommodationSchema = z.object({
  allowanceRate: z.coerce
    .number()
    .nonnegative("Allowance rate must be zero or greater."),
});

const teamAllowanceItemSchema = z.object({
  allowanceType: z.enum(TEAM_ALLOWANCE_TYPES, {
    message: `Team allowance type must be one of: ${TEAM_ALLOWANCE_TYPES.join(", ")}.`,
  }),
  allowanceRate: z.coerce
    .number()
    .nonnegative("Allowance rate must be zero or greater."),
});

const teamAllowanceSchema = z.object({
  employeeId: z.coerce
    .number()
    .int("Employee ID must be a valid number.")
    .positive("Employee ID must be a positive number."),
  allowances: z
    .array(teamAllowanceItemSchema)
    .min(1, "At least one allowance item is required per team member."),
});

const financeAllowanceSchema = z.object({
  actionBy: z.coerce
    .number()
    .int("Action by must be a valid number.")
    .positive("Action by must be a positive number."),
  payment: z.object({
    bankName: z.string().trim().optional().nullable(),
    transferToAccount: z.string().trim().optional().nullable(),
    accountName: z.string().trim().optional().nullable(),
    transactionNo: z.string().trim().optional().nullable(),
    transactionDate: z.string().trim().optional().nullable(),
    totalAmount: z.coerce.number().nonnegative().optional().nullable(),
  }),
  accommodation: accommodationSchema.optional().nullable(),
  teamAllowances: z
    .array(teamAllowanceSchema)
    .min(1, "At least one team member allowance is required."),
});

const uploadEvidenceSchema = z.object({
  imagePaths: z
    .array(requiredString("Image path"))
    .min(1, "At least one image path is required."),
});

const businessTripIdParamSchema = z.object({
  id: requiredString("Business trip ID"),
});

module.exports = {
  createBusinessTripSchema,
  updateBusinessTripSchema,
  filterBusinessTripSchema,
  approveBusinessTripSchema,
  financeAllowanceSchema,
  uploadEvidenceSchema,
  businessTripIdParamSchema,
};
