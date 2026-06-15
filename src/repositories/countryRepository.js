const { oracledb, getConnection } = require("../utils/db");

class CountryRepository {
  async findAll() {
    let conn;
    try {
      conn = await getConnection();
      const result = await conn.execute(
        `SELECT country_id as "countryId", country_name AS "countryName", region_id AS "regionId" FROM countries`,
      );
      return result.rows;
    } finally {
      if (conn) await conn.close();
    }
  }

  async findById(id) {
    let conn;
    try {
      conn = await getConnection();
      const result = await conn.execute(
        `SELECT country_id as "countryId", country_name AS "countryName", region_id AS "regionId" FROM countries WHERE country_id = :id`,
        { id: { val: String(id), type: oracledb.STRING } },
      );
      return result.rows[0] || null;
    } finally {
      if (conn) await conn.close();
    }
  }

  async create(countryId, countryName, regionId) {
    let conn;
    try {
      conn = await getConnection();
      await conn.execute(
        `INSERT INTO countries (country_id, country_name, region_id) VALUES (:countryId, :countryName, :regionId)`,
        {
          countryId: { val: String(countryId), type: oracledb.STRING },
          countryName,
          regionId: { val: String(regionId), type: oracledb.STRING },
        },
        { autoCommit: true },
      );
      return {
        countryId: String(countryId),
        countryName,
        regionId: String(regionId),
      };
    } finally {
      if (conn) await conn.close();
    }
  }

  async update(countryId, countryName, regionId) {
    let conn;
    try {
      conn = await getConnection();
      const sql = `
    UPDATE countries 
    SET country_name = :countryName, region_id = :regionId
    WHERE country_id = :countryId 
    RETURNING country_id, country_name, region_id INTO :out_id, :out_name, :out_region
    `;
      const result = await conn.execute(
        sql,
        {
          countryId: { val: String(countryId), type: oracledb.STRING },
          countryName,
          regionId: { val: String(regionId), type: oracledb.STRING },
          out_id: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
          out_name: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
          out_region: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
        },
        { autoCommit: true },
      );
      if (result.rowsAffected === 0) return null;
      return {
        countryId: result.outBinds.out_id[0],
        countryName: result.outBinds.out_name[0],
        regionId: result.outBinds.out_region[0],
      };
    } finally {
      if (conn) await conn.close();
    }
  }

  async delete(id) {
    let conn;
    try {
      conn = await getConnection();
      const sql = `DELETE FROM countries WHERE country_id = :id`;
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

  async insertBulk(conn, regionId, countries) {
    const query = `
        INSERT INTO countries (country_id, country_name, region_id) 
        VALUES (:countryId, :countryName, :regionId)
    `;

    // Looping untuk mengeksekusi query insert satu per satu
    for (const country of countries) {
      await conn.execute(query, {
        countryId: country.countryId,
        countryName: country.countryName,
        regionId: regionId,
      });
      // Jangan gunakan autocommit disini,karena kita insert bulk data
      // Lakukan autocommit  di layer Service.
    }
  }
}

module.exports = new CountryRepository();
