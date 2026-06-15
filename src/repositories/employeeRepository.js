const { getConnection } = require("../utils/db");

class EmployeeRepository {
  async findAllWithDepartment() {
    let conn;
    try {
      conn = await getConnection();
      const query = `
                SELECT
                    e.employee_id,
                    e.first_name,
                    e.last_name,
                    e.email,
                    e.phone_number,
                    e.hire_date,
                    e.job_id,
                    e.salary,
                    e.manager_id,
                    m.first_name AS manager_first_name,
                    m.last_name  AS manager_last_name,
                    m.first_name || ' ' || m.last_name AS manager_name,
                    d.department_id,
                    d.department_name
                FROM employees e
                LEFT JOIN employees m ON e.manager_id = m.employee_id
                LEFT JOIN departments d ON e.department_id = d.department_id
                ORDER BY e.employee_id
            `;

      const result = await conn.execute(query);
      const rows = result.rows; // Array berisi objek hasil query

      // PROSES MAPPING KE NESTED OBJECT (One-to-Many)
      // .reduce() digunakan untuk grouping otomatis berdassarkan department_id
      const nestedData = rows.reduce((acc, row) => {
        // Cari tahu apakah department ini sudah masuk ke dalam akumulator (acc)
        let department = acc.find(
          (item) => item.departmentId === row.DEPARTMENT_ID,
        );

        // Jika department belum ada di akumulator, buat objek department baru
        if (!department) {
          department = {
            departmentId: row.DEPARTMENT_ID,
            departmentName: row.DEPARTMENT_NAME,
            employees: [], // conntaine/wadah tuk nampung relasi many
          };
          acc.push(department);
        }

        // Jika kolom employee_id tidak null, masukkan ke dalam array employees milik department ini
        if (row.EMPLOYEE_ID) {
          department.employees.push({
            employeeId: row.EMPLOYEE_ID,
            employeeName: row.FIRST_NAME + ' ' + row.LAST_NAME,
            employeeEmail: row.EMAIL,
            employeePhone: row.PHONE_NUMBER,
            employeeHireDate: row.HIRE_DATE,
            employeeJobId: row.JOB_ID,
            employeeSalary: row.SALARY,
            employeeManagerName: row.MANAGER_NAME,
          });
        }

        return acc;
      }, []);

      return nestedData;
    } catch (error) {
      console.error(
        "Error in EmployeeRepository.findAllWithDepartment:",
        error.message,
      );
      throw error;
    } finally {
      if (conn) await conn.close();
    }
  }
}

module.exports = new EmployeeRepository();