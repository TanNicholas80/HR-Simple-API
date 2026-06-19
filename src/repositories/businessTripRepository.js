const { oracledb, getConnection } = require("../utils/db");

const LIST_SELECT = `
  SELECT
    bt.business_trip_id AS "businessTripId",
    TO_CHAR(bt.business_trip_dates, 'DD/MM/YYYY') AS "businessTripDates",
    bt.business_trip_purposes AS "businessTripPurposes",
    bt.business_trip_destination AS "businessTripDestination",
    TO_CHAR(bt.business_trip_start_date, 'DD/MM/YYYY') AS "businessTripStartDate",
    TO_CHAR(bt.business_trip_end_date, 'DD/MM/YYYY') AS "businessTripEndDate",
    (bt.business_trip_end_date - bt.business_trip_start_date) + 1 AS "tripDurationDays",
    bt.business_trip_status AS "businessTripStatus",
    bt.business_trip_approved_by AS "businessTripApprovedBy",
    bt.business_trip_approved_notes AS "businessTripApprovedNotes",
    d.destination_city_start_short || '-' || d.destination_city_end_short AS "destinationRoute",
    d.destination_city_start AS "destinationCityStart",
    d.destination_city_end AS "destinationCityEnd",
    e.first_name || ' ' || e.last_name AS "approvedByName",
    (
      SELECT LISTAGG(emp.first_name || ' ' || emp.last_name, ', ')
        WITHIN GROUP (ORDER BY emp.first_name)
      FROM business_trip_teams t
      JOIN employees emp ON t.employee_id = emp.employee_id
      WHERE t.business_trip_id = bt.business_trip_id
    ) AS "teams",
    (
      SELECT NVL(SUM(a.allowance_rate * a.allowance_qty), 0)
      FROM business_trip_allowances a
      WHERE a.business_trip_id = bt.business_trip_id
    ) AS "totalAllowances"
  FROM business_trip bt
  LEFT JOIN destinations d ON bt.business_trip_destination = d.destination_id
  LEFT JOIN employees e ON bt.business_trip_approved_by = e.employee_id
`;

class BusinessTripRepository {
  async findAll() {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `${LIST_SELECT}
         ORDER BY bt.business_trip_dates DESC`,
      );

      return result.rows;
    } catch (error) {
      console.error("Error in BusinessTripRepository.findAll:", error.message);
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async filterPeriod(
    startDate,
    endDate,
    businessTripStatus = null,
    keyword = null,
  ) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `SELECT
    bt.business_trip_id AS "businessTripId",
    TO_CHAR(bt.business_trip_dates, 'DD/MM/YYYY') AS "businessTripDates",
    bt.business_trip_purposes AS "businessTripPurposes",
    bt.business_trip_destination AS "businessTripDestination",
    TO_CHAR(bt.business_trip_start_date, 'DD/MM/YYYY') AS "businessTripStartDate",
    TO_CHAR(bt.business_trip_end_date, 'DD/MM/YYYY') AS "businessTripEndDate",
    (bt.business_trip_end_date - bt.business_trip_start_date) + 1 AS "tripDurationDays",
    bt.business_trip_status AS "businessTripStatus",
    bt.business_trip_approved_by AS "businessTripApprovedBy",
    bt.business_trip_approved_notes AS "businessTripApprovedNotes",
    d.destination_city_start_short || '-' || d.destination_city_end_short AS "destinationRoute",
    d.destination_city_start AS "destinationCityStart",
    d.destination_city_end AS "destinationCityEnd",
    e.first_name || ' ' || e.last_name AS "approvedByName",
    (
      SELECT LISTAGG(emp.first_name || ' ' || emp.last_name, ', ')
        WITHIN GROUP (ORDER BY emp.first_name)
      FROM business_trip_teams t
      JOIN employees emp ON t.employee_id = emp.employee_id
      WHERE t.business_trip_id = bt.business_trip_id
    ) AS "teams",
    (
      SELECT NVL(SUM(a.allowance_rate * a.allowance_qty), 0)
      FROM business_trip_allowances a
      WHERE a.business_trip_id = bt.business_trip_id
    ) AS "totalAllowances"
  FROM business_trip bt
  LEFT JOIN destinations d ON bt.business_trip_destination = d.destination_id
  LEFT JOIN employees e ON bt.business_trip_approved_by = e.employee_id
         WHERE bt.business_trip_start_date >= TO_DATE(:startDate, 'YYYY-MM-DD')
           AND bt.business_trip_end_date <= TO_DATE(:endDate, 'YYYY-MM-DD')
           AND (
             :businessTripStatus IS NULL
             OR LOWER(bt.business_trip_status) = LOWER(:businessTripStatus)
           )
           AND (
             :keyword IS NULL
             OR TO_CHAR(bt.business_trip_id) LIKE '%' || :keyword || '%'
             OR EXISTS (
               SELECT 1
               FROM business_trip_teams t2
               JOIN employees e2 ON t2.employee_id = e2.employee_id
               WHERE t2.business_trip_id = bt.business_trip_id
                 AND UPPER(e2.first_name || ' ' || e2.last_name) LIKE '%' || UPPER(:keyword) || '%'
             )
           )
         ORDER BY bt.business_trip_dates DESC`,
        {
          startDate: { val: String(startDate), type: oracledb.STRING },
          endDate: { val: String(endDate), type: oracledb.STRING },
          businessTripStatus: businessTripStatus
            ? { val: String(businessTripStatus), type: oracledb.STRING }
            : { val: null, type: oracledb.STRING },
          keyword: keyword
            ? { val: String(keyword).trim(), type: oracledb.STRING }
            : { val: null, type: oracledb.STRING },
        },
      );

      return result.rows;
    } catch (error) {
      console.error(
        "Error in BusinessTripRepository.filterPeriod:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async findById(businessTripId) {
    let conn;
    try {
      conn = await getConnection();

      const tripResult = await conn.execute(
        `
          SELECT
            bt.business_trip_id AS "businessTripId",
            TO_CHAR(bt.business_trip_dates, 'DD/MM/YYYY') AS "businessTripDates",
            bt.business_trip_purposes AS "businessTripPurposes",
            bt.business_trip_destination AS "businessTripDestination",
            TO_CHAR(bt.business_trip_start_date, 'DD/MM/YYYY') AS "businessTripStartDate",
            TO_CHAR(bt.business_trip_end_date, 'DD/MM/YYYY') AS "businessTripEndDate",
            (bt.business_trip_end_date - bt.business_trip_start_date) + 1 AS "tripDurationDays",
            bt.business_trip_status AS "businessTripStatus",
            bt.business_trip_approved_by AS "businessTripApprovedBy",
            bt.business_trip_approved_notes AS "businessTripApprovedNotes",
            d.destination_id AS "destinationId",
            d.destination_city_start AS "destinationCityStart",
            d.destination_city_start_short AS "destinationCityStartShort",
            d.destination_city_end AS "destinationCityEnd",
            d.destination_city_end_short AS "destinationCityEndShort",
            d.destination_city_start_short || '-' || d.destination_city_end_short AS "destinationRoute",
            e.first_name || ' ' || e.last_name AS "approvedByName"
          FROM business_trip bt
          LEFT JOIN destinations d ON bt.business_trip_destination = d.destination_id
          LEFT JOIN employees e ON bt.business_trip_approved_by = e.employee_id
          WHERE bt.business_trip_id = :businessTripId
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      if (!tripResult.rows[0]) return null;

      const teamsResult = await conn.execute(
        `
          SELECT
            t.employee_id AS "employeeId",
            e.first_name AS "firstName",
            e.last_name AS "lastName",
            e.first_name || ' ' || e.last_name AS "employeeName"
          FROM business_trip_teams t
          JOIN employees e ON t.employee_id = e.employee_id
          WHERE t.business_trip_id = :businessTripId
          ORDER BY e.first_name, e.last_name
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      return {
        ...tripResult.rows[0],
        teams: teamsResult.rows,
      };
    } catch (error) {
      console.error("Error in BusinessTripRepository.findById:", error.message);
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async create(
    destinationId,
    purpose,
    startDate,
    endDate,
    teamEmployeeIds,
    actionBy = null,
  ) {
    let conn;
    try {
      conn = await getConnection();

      const tripResult = await conn.execute(
        `
          INSERT INTO business_trip (
            business_trip_dates,
            business_trip_purposes,
            business_trip_destination,
            business_trip_start_date,
            business_trip_end_date,
            business_trip_approved_notes
          ) VALUES (
            SYSDATE,
            :purpose,
            :destinationId,
            TO_DATE(:startDate, 'YYYY-MM-DD'),
            TO_DATE(:endDate, 'YYYY-MM-DD'),
            ''
          )
          RETURNING business_trip_id INTO :id
        `,
        {
          purpose: { val: String(purpose), type: oracledb.STRING },
          destinationId: {
            val: Number(destinationId),
            type: oracledb.NUMBER,
          },
          startDate: { val: String(startDate), type: oracledb.STRING },
          endDate: { val: String(endDate), type: oracledb.STRING },
          id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
        },
      );

      const businessTripId = tripResult.outBinds.id[0];

      for (const employeeId of teamEmployeeIds) {
        await conn.execute(
          `
            INSERT INTO business_trip_teams (business_trip_id, employee_id)
            VALUES (:businessTripId, :employeeId)
          `,
          {
            businessTripId: {
              val: Number(businessTripId),
              type: oracledb.NUMBER,
            },
            employeeId: { val: Number(employeeId), type: oracledb.NUMBER },
          },
        );
      }

      await conn.execute(
        `
          INSERT INTO business_trip_history (
            business_trip_id,
            status_changed_to,
            action_by,
            action_notes
          ) VALUES (
            :businessTripId,
            'request',
            :actionBy,
            NULL
          )
        `,
        {
          businessTripId: {
            val: Number(businessTripId),
            type: oracledb.NUMBER,
          },
          actionBy: actionBy
            ? { val: Number(actionBy), type: oracledb.NUMBER }
            : { val: null, type: oracledb.NUMBER },
        },
      );

      await conn.commit();

      return this.findById(businessTripId);
    } catch (error) {
      if (conn) await conn.rollback();
      console.error("Error in BusinessTripRepository.create:", error.message);
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async update(
    businessTripId,
    destinationId,
    purpose,
    startDate,
    endDate,
    teamEmployeeIds,
  ) {
    let conn;
    try {
      conn = await getConnection();

      const updateResult = await conn.execute(
        `
          UPDATE business_trip
          SET
            business_trip_purposes = :purpose,
            business_trip_destination = :destinationId,
            business_trip_start_date = TO_DATE(:startDate, 'YYYY-MM-DD'),
            business_trip_end_date = TO_DATE(:endDate, 'YYYY-MM-DD')
          WHERE business_trip_id = :businessTripId
        `,
        {
          purpose: { val: String(purpose), type: oracledb.STRING },
          destinationId: {
            val: Number(destinationId),
            type: oracledb.NUMBER,
          },
          startDate: { val: String(startDate), type: oracledb.STRING },
          endDate: { val: String(endDate), type: oracledb.STRING },
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      if (updateResult.rowsAffected === 0) return null;

      await conn.execute(
        `
          DELETE FROM business_trip_teams
          WHERE business_trip_id = :businessTripId
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      for (const employeeId of teamEmployeeIds) {
        await conn.execute(
          `
            INSERT INTO business_trip_teams (business_trip_id, employee_id)
            VALUES (:businessTripId, :employeeId)
          `,
          {
            businessTripId: {
              val: Number(businessTripId),
              type: oracledb.NUMBER,
            },
            employeeId: { val: Number(employeeId), type: oracledb.NUMBER },
          },
        );
      }

      await conn.commit();

      return this.findById(businessTripId);
    } catch (error) {
      if (conn) await conn.rollback();
      console.error("Error in BusinessTripRepository.update:", error.message);
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async delete(businessTripId) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `DELETE FROM business_trip WHERE business_trip_id = :businessTripId`,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
        { autoCommit: true },
      );

      return result.rowsAffected > 0;
    } catch (error) {
      console.error("Error in BusinessTripRepository.delete:", error.message);
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async findAllowanceRowsByTripId(businessTripId) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `
          SELECT
            a.allowance_id AS "allowanceId",
            a.allowance_type AS "allowanceType",
            a.allowance_rate AS "allowanceRate",
            a.allowance_qty AS "allowanceQty",
            (a.allowance_rate * a.allowance_qty) AS "subtotal",
            a.employee_id AS "employeeId",
            e.first_name || ' ' || e.last_name AS "employeeName"
          FROM business_trip_allowances a
          LEFT JOIN employees e ON a.employee_id = e.employee_id
          WHERE a.business_trip_id = :businessTripId
          ORDER BY a.employee_id NULLS FIRST, a.allowance_type
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      return result.rows;
    } catch (error) {
      console.error(
        "Error in BusinessTripRepository.findAllowanceRowsByTripId:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async findAllowancesByTripId(businessTripId, teamMembers = []) {
    const rows = await this.findAllowanceRowsByTripId(businessTripId);
    return this.formatAllowanceBreakdown(rows, teamMembers);
  }

  formatAllowanceBreakdown(rows, teamMembers = []) {
    const accommodationRow = rows.find(
      (row) =>
        String(row.allowanceType).toLowerCase() === "accommodation" &&
        (row.employeeId === null || row.employeeId === undefined),
    );

    const accommodation = accommodationRow
      ? {
          allowanceType: "accommodation",
          allowanceRate: Number(accommodationRow.allowanceRate),
          allowanceQty: Number(accommodationRow.allowanceQty),
          subtotal: Number(accommodationRow.subtotal),
        }
      : null;

    const subTotalAccommodation = accommodation?.subtotal ?? 0;
    const teamMap = new Map();

    for (const member of teamMembers) {
      teamMap.set(Number(member.employeeId), {
        employeeId: Number(member.employeeId),
        employeeName: member.employeeName,
        items: [],
        employeeTotal: 0,
      });
    }

    for (const row of rows) {
      const allowanceType = String(row.allowanceType).toLowerCase();

      if (allowanceType === "accommodation" || row.employeeId == null) {
        continue;
      }

      const employeeId = Number(row.employeeId);

      if (!teamMap.has(employeeId)) {
        teamMap.set(employeeId, {
          employeeId,
          employeeName: row.employeeName ?? null,
          items: [],
          employeeTotal: 0,
        });
      }

      const item = {
        allowanceType,
        allowanceRate: Number(row.allowanceRate),
        allowanceQty: Number(row.allowanceQty),
        subtotal: Number(row.subtotal),
      };

      const team = teamMap.get(employeeId);
      team.items.push(item);
      team.employeeTotal += item.subtotal;
    }

    const teams = Array.from(teamMap.values());
    const subTotalAllowances = teams.reduce(
      (sum, team) => sum + team.employeeTotal,
      0,
    );

    return {
      accommodation,
      subTotalAccommodation,
      subTotalAllowances,
      totalExpenditure: subTotalAccommodation + subTotalAllowances,
      teams,
    };
  }

  async findHistoryByTripId(businessTripId) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `
          SELECT
            h.history_id AS "historyId",
            h.status_changed_to AS "statusChangedTo",
            h.action_date AS "actionDate",
            h.action_notes AS "actionNotes",
            h.action_by AS "actionBy",
            e.first_name || ' ' || e.last_name AS "actionByName"
          FROM business_trip_history h
          LEFT JOIN employees e ON h.action_by = e.employee_id
          WHERE h.business_trip_id = :businessTripId
          ORDER BY h.action_date ASC
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      return result.rows;
    } catch (error) {
      console.error(
        "Error in BusinessTripRepository.findHistoryByTripId:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async approveBusinessTrip(businessTripId, approvedBy, notes, status) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `
          UPDATE business_trip
          SET
            business_trip_status = :status,
            business_trip_approved_by = :approvedBy,
            business_trip_approved_notes = :notes
          WHERE business_trip_id = :businessTripId
          RETURNING
            business_trip_id,
            business_trip_status,
            business_trip_approved_by,
            business_trip_approved_notes
          INTO
            :out_id,
            :out_status,
            :out_approved_by,
            :out_notes
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
          approvedBy: { val: Number(approvedBy), type: oracledb.NUMBER },
          notes: { val: String(notes ?? ""), type: oracledb.STRING },
          status: { val: String(status), type: oracledb.STRING },
          out_id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
          out_status: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
          out_approved_by: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
          out_notes: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
        },
      );

      if (result.rowsAffected === 0) return null;

      await conn.execute(
        `
          INSERT INTO business_trip_history (
            business_trip_id,
            status_changed_to,
            action_by,
            action_notes
          ) VALUES (
            :businessTripId,
            'approval',
            :approvedBy,
            :notes
          )
        `,
        {
          businessTripId: {
            val: Number(businessTripId),
            type: oracledb.NUMBER,
          },
          approvedBy: { val: Number(approvedBy), type: oracledb.NUMBER },
          notes: { val: notes ?? null, type: oracledb.STRING },
        },
      );

      await conn.commit();

      return {
        businessTripId: result.outBinds.out_id[0],
        businessTripStatus: result.outBinds.out_status[0],
        businessTripApprovedBy: result.outBinds.out_approved_by[0],
        businessTripApprovedNotes: result.outBinds.out_notes[0],
      };
    } catch (error) {
      if (conn) await conn.rollback();
      console.error(
        "Error in BusinessTripRepository.approveBusinessTrip:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async financeAllowance(businessTripId, paymentData, allowanceRecords, actionBy) {
    let conn;
    try {
      conn = await getConnection();

      const totalAmount = allowanceRecords.reduce(
        (sum, item) =>
          sum + Number(item.allowanceRate) * Number(item.allowanceQty),
        0,
      );

      await conn.execute(
        `
          DELETE FROM business_trip_payments
          WHERE business_trip_id = :businessTripId
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      await conn.execute(
        `
          INSERT INTO business_trip_payments (
            business_trip_id,
            bank_name,
            transfer_to_account,
            account_name,
            transaction_no,
            transaction_date,
            total_amount
          ) VALUES (
            :businessTripId,
            :bankName,
            :transferToAccount,
            :accountName,
            :transactionNo,
            TO_DATE(:transactionDate, 'YYYY-MM-DD'),
            :totalAmount
          )
        `,
        {
          businessTripId: {
            val: Number(businessTripId),
            type: oracledb.NUMBER,
          },
          bankName: {
            val: paymentData.bankName ?? null,
            type: oracledb.STRING,
          },
          transferToAccount: {
            val: paymentData.transferToAccount ?? null,
            type: oracledb.STRING,
          },
          accountName: {
            val: paymentData.accountName ?? null,
            type: oracledb.STRING,
          },
          transactionNo: {
            val: paymentData.transactionNo ?? null,
            type: oracledb.STRING,
          },
          transactionDate: {
            val: paymentData.transactionDate ?? null,
            type: oracledb.STRING,
          },
          totalAmount: {
            val: paymentData.totalAmount ?? totalAmount,
            type: oracledb.NUMBER,
          },
        },
      );

      await conn.execute(
        `
          DELETE FROM business_trip_allowances
          WHERE business_trip_id = :businessTripId
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      for (const allowance of allowanceRecords) {
        await conn.execute(
          `
            INSERT INTO business_trip_allowances (
              business_trip_id,
              employee_id,
              allowance_type,
              allowance_rate,
              allowance_qty
            ) VALUES (
              :businessTripId,
              :employeeId,
              :allowanceType,
              :allowanceRate,
              :allowanceQty
            )
          `,
          {
            businessTripId: {
              val: Number(businessTripId),
              type: oracledb.NUMBER,
            },
            employeeId:
              allowance.employeeId == null
                ? { val: null, type: oracledb.NUMBER }
                : {
                    val: Number(allowance.employeeId),
                    type: oracledb.NUMBER,
                  },
            allowanceType: {
              val: String(allowance.allowanceType).toLowerCase(),
              type: oracledb.STRING,
            },
            allowanceRate: {
              val: Number(allowance.allowanceRate),
              type: oracledb.NUMBER,
            },
            allowanceQty: {
              val: Number(allowance.allowanceQty),
              type: oracledb.NUMBER,
            },
          },
        );
      }

      await conn.execute(
        `
          UPDATE business_trip
          SET business_trip_status = 'processed'
          WHERE business_trip_id = :businessTripId
        `,
        {
          businessTripId: {
            val: String(businessTripId),
            type: oracledb.STRING,
          },
        },
      );

      await conn.execute(
        `
          INSERT INTO business_trip_history (
            business_trip_id,
            status_changed_to,
            action_by,
            action_notes
          ) VALUES (
            :businessTripId,
            'process',
            :actionBy,
            NULL
          )
        `,
        {
          businessTripId: {
            val: Number(businessTripId),
            type: oracledb.NUMBER,
          },
          actionBy: actionBy
            ? { val: Number(actionBy), type: oracledb.NUMBER }
            : { val: null, type: oracledb.NUMBER },
        },
      );

      await conn.commit();

      return {
        businessTripId: Number(businessTripId),
        businessTripStatus: "processed",
        payment: {
          ...paymentData,
          totalAmount: paymentData.totalAmount ?? totalAmount,
        },
      };
    } catch (error) {
      if (conn) await conn.rollback();
      console.error(
        "Error in BusinessTripRepository.financeAllowance:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async uploadEvidence(businessTripId, imagePaths) {
    let conn;
    try {
      conn = await getConnection();

      const uploaded = [];

      for (const imagePath of imagePaths) {
        const result = await conn.execute(
          `
            INSERT INTO business_trip_evidence (
              business_trip_id,
              business_trip_evidence_image
            ) VALUES (
              :businessTripId,
              :imagePath
            )
            RETURNING business_trip_evidence_id INTO :id
          `,
          {
            businessTripId: {
              val: Number(businessTripId),
              type: oracledb.NUMBER,
            },
            imagePath: { val: String(imagePath), type: oracledb.STRING },
            id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
          },
        );

        uploaded.push({
          businessTripEvidenceId: result.outBinds.id[0],
          businessTripId: Number(businessTripId),
          businessTripEvidenceImage: String(imagePath),
        });
      }

      await conn.commit();

      return uploaded;
    } catch (error) {
      if (conn) await conn.rollback();
      console.error(
        "Error in BusinessTripRepository.uploadEvidence:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }
}

module.exports = new BusinessTripRepository();
