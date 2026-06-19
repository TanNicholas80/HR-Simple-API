const { oracledb, getConnection } = require("../utils/db");

class OvertimeRepository {
  async findAll(employeeId = null) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `
          SELECT
    o.overtime_id AS "overtimeId",
    o.overtime_employee AS "overtimeEmployee",
    TO_CHAR(o.overtime_date, 'DD/MM/YYYY') AS "overtimeDate",
    o.overtime_project AS "overtimeProject",
    TO_CHAR(o.overtime_start_time, 'HH24:MI') AS "overtimeStartTime",
    TO_CHAR(o.overtime_end_time, 'HH24:MI') AS "overtimeEndTime",
    ROUND((o.overtime_end_time - o.overtime_start_time) * 24, 2) AS "totalHours",
    INITCAP(o.overtime_status) AS "overtimeStatus",
    o.overtime_approved_notes AS "overtimeApprovedNotes",
    o.overtime_approved_by AS "overtimeApprovedBy",
    TRIM(e.first_name || ' ' || e.last_name) AS "employeeName",
    NULLIF(TRIM(m.first_name || ' ' || m.last_name), '') AS "approvedByName"
  FROM overtime o
  LEFT JOIN employees e ON o.overtime_employee = e.employee_id
  LEFT JOIN employees m ON o.overtime_approved_by = m.employee_id
          WHERE (:employeeId IS NULL OR o.overtime_employee = :employeeId)
          ORDER BY o.overtime_date DESC
        `,
        {
          employeeId: employeeId
            ? { val: String(employeeId), type: oracledb.STRING }
            : { val: null, type: oracledb.STRING },
        },
      );

      return result.rows;
    } catch (error) {
      console.error("Error in OvertimeRepository.findAll:", error.message);
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async createOvertime(
    overtimeProject,
    overtimeDate,
    overtimeStartTime,
    overtimeEndTime,
    overtimeEmployee,
  ) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `
          INSERT INTO overtime (
            overtime_employee,
            overtime_date,
            overtime_project,
            overtime_start_time,
            overtime_end_time
          ) VALUES (
            :overtimeEmployee,
            TO_DATE(:overtimeDate, 'YYYY-MM-DD'),
            :overtimeProject,
            TO_DATE(:overtimeDate || ' ' || :overtimeStartTime, 'YYYY-MM-DD HH24:MI:SS'),
            TO_DATE(:overtimeDate || ' ' || :overtimeEndTime, 'YYYY-MM-DD HH24:MI:SS')
          )
          RETURNING overtime_id INTO :id
        `,
        {
          overtimeEmployee: {
            val: String(overtimeEmployee),
            type: oracledb.STRING,
          },
          overtimeDate: { val: String(overtimeDate), type: oracledb.STRING },
          overtimeProject: {
            val: String(overtimeProject),
            type: oracledb.STRING,
          },
          overtimeStartTime: {
            val: String(overtimeStartTime),
            type: oracledb.STRING,
          },
          overtimeEndTime: {
            val: String(overtimeEndTime),
            type: oracledb.STRING,
          },
          id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
        },
        { autoCommit: true },
      );

      return {
        overtimeId: result.outBinds.id[0],
        overtimeEmployee: String(overtimeEmployee),
        overtimeProject: String(overtimeProject),
        overtimeDate: String(overtimeDate),
        overtimeStartTime: String(overtimeStartTime),
        overtimeEndTime: String(overtimeEndTime),
        overtimeStatus: "Request",
      };
    } finally {
      if (conn) await conn.close();
    }
  }

  async updateOvertime(
    overtimeId,
    overtimeProject,
    overtimeDate,
    overtimeStartTime,
    overtimeEndTime,
  ) {
    let conn;
    try {
      conn = await getConnection();

      const sql = `
        UPDATE overtime
        SET
          overtime_project = :overtimeProject,
          overtime_date = TO_DATE(:overtimeDate, 'YYYY-MM-DD'),
          overtime_start_time = TO_DATE(:overtimeDate || ' ' || :overtimeStartTime, 'YYYY-MM-DD HH24:MI:SS'),
          overtime_end_time = TO_DATE(:overtimeDate || ' ' || :overtimeEndTime, 'YYYY-MM-DD HH24:MI:SS')
        WHERE overtime_id = :overtimeId
        RETURNING overtime_id INTO :id
      `;

      const result = await conn.execute(
        sql,
        {
          overtimeProject: {
            val: String(overtimeProject),
            type: oracledb.STRING,
          },
          overtimeDate: { val: String(overtimeDate), type: oracledb.STRING },
          overtimeStartTime: {
            val: String(overtimeStartTime),
            type: oracledb.STRING,
          },
          overtimeEndTime: {
            val: String(overtimeEndTime),
            type: oracledb.STRING,
          },
          overtimeId: { val: String(overtimeId), type: oracledb.STRING },
          id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
        },
        { autoCommit: true },
      );

      if (result.rowsAffected === 0) return null;
      return {
        overtimeId: result.outBinds.id[0],
        overtimeProject: String(overtimeProject),
        overtimeDate: String(overtimeDate),
        overtimeStartTime: String(overtimeStartTime),
        overtimeEndTime: String(overtimeEndTime),
      };
    } finally {
      if (conn) await conn.close();
    }
  }

  async deleteOvertime(id) {
    let conn;
    try {
      conn = await getConnection();
      const sql = `DELETE FROM overtime WHERE overtime_id = :id`;
      const result = await conn.execute(
        sql,
        { id: { val: String(id), type: oracledb.STRING } },
        { autoCommit: true },
      );
      // Mengembalikan nilai true jika berhasil dihapus, false jika ID tidak ketemu;
      return result.rowsAffected > 0;
    } finally {
      if (conn) await conn.close();
    }
  }

  async filterOvertime(periodYear, periodMonth, employeeId = null) {
    let conn;
    try {
      conn = await getConnection();

      const result = await conn.execute(
        `
          SELECT
    o.overtime_id AS "overtimeId",
    o.overtime_employee AS "overtimeEmployee",
    TO_CHAR(o.overtime_date, 'DD/MM/YYYY') AS "overtimeDate",
    o.overtime_project AS "overtimeProject",
    TO_CHAR(o.overtime_start_time, 'HH24:MI') AS "overtimeStartTime",
    TO_CHAR(o.overtime_end_time, 'HH24:MI') AS "overtimeEndTime",
    ROUND((o.overtime_end_time - o.overtime_start_time) * 24, 2) AS "totalHours",
    INITCAP(o.overtime_status) AS "overtimeStatus",
    o.overtime_approved_notes AS "overtimeApprovedNotes",
    o.overtime_approved_by AS "overtimeApprovedBy",
    TRIM(e.first_name || ' ' || e.last_name) AS "employeeName",
    NULLIF(TRIM(m.first_name || ' ' || m.last_name), '') AS "approvedByName"
  FROM overtime o
  LEFT JOIN employees e ON o.overtime_employee = e.employee_id
  LEFT JOIN employees m ON o.overtime_approved_by = m.employee_id
          WHERE EXTRACT(YEAR FROM o.overtime_date) = :periodYear
            AND EXTRACT(MONTH FROM o.overtime_date) = :periodMonth
            AND (:employeeId IS NULL OR o.overtime_employee = :employeeId)
          ORDER BY o.overtime_date DESC
        `,
        {
          periodYear: { val: Number(periodYear), type: oracledb.NUMBER },
          periodMonth: { val: Number(periodMonth), type: oracledb.NUMBER },
          employeeId: employeeId
            ? { val: String(employeeId), type: oracledb.STRING }
            : { val: null, type: oracledb.STRING },
        },
      );

      return result.rows;
    } catch (error) {
      console.error(
        "Error in OvertimeRepository.filterOvertime:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }

  async approveOvertime(overtimeId, approvedBy, overtimeNotes, overtimeStatus) {
    let conn;
    try {
      conn = await getConnection();

      const sql = `
        UPDATE overtime
        SET
          overtime_status = :overtimeStatus,
          overtime_approved_notes = :overtimeNotes,
          overtime_approved_by = :approvedBy
        WHERE overtime_id = :overtimeId
        RETURNING
          overtime_id,
          overtime_status,
          overtime_approved_notes,
          overtime_approved_by
        INTO
          :out_id,
          :out_status,
          :out_approved_notes,
          :out_approved_by
      `;

      const result = await conn.execute(
        sql,
        {
          overtimeId: { val: String(overtimeId), type: oracledb.STRING },
          approvedBy: { val: String(approvedBy), type: oracledb.STRING },
          overtimeNotes: {
            val: overtimeNotes ?? null,
            type: oracledb.STRING,
          },
          overtimeStatus: {
            val: String(overtimeStatus),
            type: oracledb.STRING,
          },
          out_id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
          out_status: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
          out_approved_notes: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
          out_approved_by: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
        },
        { autoCommit: true },
      );

      if (result.rowsAffected === 0) return null;

      return {
        overtimeId: result.outBinds.out_id[0],
        overtimeStatus: result.outBinds.out_status[0],
        overtimeApprovedNotes: result.outBinds.out_approved_notes[0],
        overtimeApprovedBy: result.outBinds.out_approved_by[0],
      };
    } catch (error) {
      console.error(
        "Error in OvertimeRepository.approveOvertime:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }
}

module.exports = new OvertimeRepository();
