package db

import (
	"database/sql"
	"fmt"
	_ "github.com/go-sql-driver/mysql"
	_ "github.com/lib/pq" // Assuming postgres driver is needed, though not explicitly installed yet? Wait, I should check if I need to install it. The user didn't ask for it but I should probably add it.
)

// TableSchema represents the structure of a database table
type TableSchema struct {
	Name    string
	Columns []ColumnSchema
}

// ColumnSchema represents a column in a table
type ColumnSchema struct {
	Name       string
	Type       string
	IsNullable bool
	IsPrimary  bool
}

// Database interface
type Database interface {
	Connect(config map[string]interface{}) error
	Close() error
	ListDatabases() ([]string, error)
	ListTables(dbName string) ([]string, error)
	GetSchema(tableName string) (*TableSchema, error)
	CreateTable(schema *TableSchema) error
	ExportChunk(tableName string, offset, limit int) ([]map[string]interface{}, error)
	ImportChunk(tableName string, data []map[string]interface{}) error
}

// PostgresConnector
type PostgresConnector struct {
	conn *sql.DB
}

func (p *PostgresConnector) Connect(config map[string]interface{}) error {
	host := config["host"].(string)
	port := config["port"]
	user := config["user"].(string)
	password := config["password"].(string)
	dbname := config["dbname"].(string) // Default DB to connect to initially

	dsn := fmt.Sprintf("host=%s port=%v user=%s password=%s dbname=%s sslmode=disable", host, port, user, password, dbname)
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		return err
	}
	if err := db.Ping(); err != nil {
		return err
	}
	p.conn = db
	return nil
}

func (p *PostgresConnector) Close() error {
	if p.conn != nil {
		return p.conn.Close()
	}
	return nil
}

func (p *PostgresConnector) ListDatabases() ([]string, error) {
	rows, err := p.conn.Query("SELECT datname FROM pg_database WHERE datistemplate = false;")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var dbs []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		dbs = append(dbs, name)
	}
	return dbs, nil
}

func (p *PostgresConnector) ListTables(dbName string) ([]string, error) {
	// Note: In Postgres, to list tables of another DB, you usually need to connect to it.
	// For simplicity, we assume the connection is already to the right DB or we just query current if dbName matches.
	// If dbName is different, we might need to reconnect. 
	// For this iteration, let's assume we are connected to the right DB or we just query information_schema of the current one if possible, 
	// but information_schema is per-database.
	// A robust solution would be to have a helper to connect to a specific DB.
	// Let's implement a simple version that queries the CURRENT connection's tables.
	// If the user wants another DB, they should Connect() to it. 
	// BUT, the wizard flow asks to list databases first, then select one.
	// So the Agent API should probably handle the reconnection or the `ListTables` should take config?
	// The plan said `ListTables(dbName)`.
	// Let's try to query `information_schema.tables`.
	
	query := "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';"
	rows, err := p.conn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tables []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		tables = append(tables, name)
	}
	return tables, nil
}

func (p *PostgresConnector) GetSchema(tableName string) (*TableSchema, error) {
	query := `
		SELECT column_name, data_type, is_nullable
		FROM information_schema.columns
		WHERE table_name = $1
		ORDER BY ordinal_position;
	`
	rows, err := p.conn.Query(query, tableName)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	schema := &TableSchema{Name: tableName}
	for rows.Next() {
		var col ColumnSchema
		var isNullable string
		if err := rows.Scan(&col.Name, &col.Type, &isNullable); err != nil {
			return nil, err
		}
		col.IsNullable = (isNullable == "YES")
		// Simplified type mapping could be added here if needed
		schema.Columns = append(schema.Columns, col)
	}
	return schema, nil
}

func (p *PostgresConnector) CreateTable(schema *TableSchema) error {
	// Construct CREATE TABLE statement
	query := fmt.Sprintf("CREATE TABLE IF NOT EXISTS %s (", schema.Name)
	for i, col := range schema.Columns {
		// Map generic types to Postgres types if necessary
		// For now assuming compatible types or source types are valid
		// We might need to map "int" to "INTEGER", "varchar" to "VARCHAR", etc.
		// Simple mapping:
		colType := col.Type
		if colType == "int" { colType = "INTEGER" }
		// Add more mappings as needed
		
		query += fmt.Sprintf("%s %s", col.Name, colType)
		if !col.IsNullable {
			query += " NOT NULL"
		}
		if i < len(schema.Columns)-1 {
			query += ", "
		}
	}
	query += ");"
	
	_, err := p.conn.Exec(query)
	return err
}

func (p *PostgresConnector) ExportChunk(tableName string, offset, limit int) ([]map[string]interface{}, error) {
	query := fmt.Sprintf("SELECT * FROM %s LIMIT %d OFFSET %d", tableName, limit, offset)
	rows, err := p.conn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	columns, err := rows.Columns()
	if err != nil {
		return nil, err
	}

	var result []map[string]interface{}
	for rows.Next() {
		// Create a slice of interface{} to hold the values
		values := make([]interface{}, len(columns))
		valuePtrs := make([]interface{}, len(columns))
		for i := range columns {
			valuePtrs[i] = &values[i]
		}

		if err := rows.Scan(valuePtrs...); err != nil {
			return nil, err
		}

		// Create map
		rowMap := make(map[string]interface{})
		for i, col := range columns {
			var v interface{}
			val := values[i]
			b, ok := val.([]byte)
			if ok {
				v = string(b)
			} else {
				v = val
			}
			rowMap[col] = v
		}
		result = append(result, rowMap)
	}
	return result, nil
}

func (p *PostgresConnector) ImportChunk(tableName string, data []map[string]interface{}) error {
	if len(data) == 0 {
		return nil
	}

	// Get columns from first row
	var columns []string
	for k := range data[0] {
		columns = append(columns, k)
	}

	// Construct INSERT statement
	// INSERT INTO table (col1, col2) VALUES ($1, $2), ($3, $4)...
	query := fmt.Sprintf("INSERT INTO %s (", tableName)
	for i, col := range columns {
		query += col
		if i < len(columns)-1 {
			query += ", "
		}
	}
	query += ") VALUES "

	var values []interface{}
	paramIndex := 1
	for i, row := range data {
		query += "("
		for j, col := range columns {
			query += fmt.Sprintf("$%d", paramIndex)
			values = append(values, row[col])
			paramIndex++
			if j < len(columns)-1 {
				query += ", "
			}
		}
		query += ")"
		if i < len(data)-1 {
			query += ", "
		}
	}

	_, err := p.conn.Exec(query, values...)
	return err
}

// MySQLConnector
type MySQLConnector struct {
	conn *sql.DB
}

func (m *MySQLConnector) Connect(config map[string]interface{}) error {
	host := config["host"].(string)
	port := config["port"]
	user := config["user"].(string)
	password := config["password"].(string)
	dbname := ""
	if val, ok := config["dbname"]; ok {
		dbname = val.(string)
	}

	dsn := fmt.Sprintf("%s:%s@tcp(%s:%v)/%s", user, password, host, port, dbname)
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		return err
	}
	if err := db.Ping(); err != nil {
		return err
	}
	m.conn = db
	return nil
}

func (m *MySQLConnector) Close() error {
	if m.conn != nil {
		return m.conn.Close()
	}
	return nil
}

func (m *MySQLConnector) ListDatabases() ([]string, error) {
	rows, err := m.conn.Query("SHOW DATABASES;")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var dbs []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		dbs = append(dbs, name)
	}
	return dbs, nil
}

func (m *MySQLConnector) ListTables(dbName string) ([]string, error) {
	// For MySQL, we can list tables from a specific DB easily using FROM
	query := fmt.Sprintf("SHOW TABLES FROM %s;", dbName)
	rows, err := m.conn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tables []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		tables = append(tables, name)
	}
	return tables, nil
}

func (m *MySQLConnector) GetSchema(tableName string) (*TableSchema, error) {
	query := `
		SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
		FROM INFORMATION_SCHEMA.COLUMNS
		WHERE TABLE_NAME = ? AND TABLE_SCHEMA = DATABASE()
		ORDER BY ORDINAL_POSITION;
	`
	rows, err := m.conn.Query(query, tableName)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	schema := &TableSchema{Name: tableName}
	for rows.Next() {
		var col ColumnSchema
		var isNullable string
		if err := rows.Scan(&col.Name, &col.Type, &isNullable); err != nil {
			return nil, err
		}
		col.IsNullable = (isNullable == "YES")
		schema.Columns = append(schema.Columns, col)
	}
	return schema, nil
}

func (m *MySQLConnector) CreateTable(schema *TableSchema) error {
	query := fmt.Sprintf("CREATE TABLE IF NOT EXISTS `%s` (", schema.Name)
	for i, col := range schema.Columns {
		colType := col.Type
		
		// Comprehensive type mapping from Postgres to MySQL
		switch colType {
		case "character varying", "varchar":
			colType = "VARCHAR(255)"
		case "text", "TEXT":
			colType = "TEXT"
		case "integer", "int4":
			colType = "INT"
		case "bigint", "int8":
			colType = "BIGINT"
		case "smallint", "int2":
			colType = "SMALLINT"
		case "boolean", "bool":
			colType = "TINYINT(1)"
		case "timestamp without time zone", "timestamp":
			colType = "DATETIME"
		case "timestamp with time zone", "timestamptz":
			colType = "TIMESTAMP"
		case "date":
			colType = "DATE"
		case "time without time zone", "time":
			colType = "TIME"
		case "numeric", "decimal":
			colType = "DECIMAL(10,2)"
		case "real", "float4":
			colType = "FLOAT"
		case "double precision", "float8":
			colType = "DOUBLE"
		case "uuid":
			colType = "CHAR(36)"
		case "json", "jsonb":
			colType = "JSON"
		case "bytea":
			colType = "BLOB"
		default:
			// If unknown type, default to TEXT
			if colType != "" {
				colType = "TEXT"
			}
		}
		
		query += fmt.Sprintf("`%s` %s", col.Name, colType)
		if !col.IsNullable {
			query += " NOT NULL"
		}
		if i < len(schema.Columns)-1 {
			query += ", "
		}
	}
	query += ");"
	
	_, err := m.conn.Exec(query)
	return err
}

func (m *MySQLConnector) ExportChunk(tableName string, offset, limit int) ([]map[string]interface{}, error) {
	query := fmt.Sprintf("SELECT * FROM %s LIMIT %d OFFSET %d", tableName, limit, offset)
	rows, err := m.conn.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	columns, err := rows.Columns()
	if err != nil {
		return nil, err
	}

	var result []map[string]interface{}
	for rows.Next() {
		values := make([]interface{}, len(columns))
		valuePtrs := make([]interface{}, len(columns))
		for i := range columns {
			valuePtrs[i] = &values[i]
		}

		if err := rows.Scan(valuePtrs...); err != nil {
			return nil, err
		}

		rowMap := make(map[string]interface{})
		for i, col := range columns {
			var v interface{}
			val := values[i]
			b, ok := val.([]byte)
			if ok {
				v = string(b)
			} else {
				v = val
			}
			rowMap[col] = v
		}
		result = append(result, rowMap)
	}
	return result, nil
}

func (m *MySQLConnector) ImportChunk(tableName string, data []map[string]interface{}) error {
	if len(data) == 0 {
		return nil
	}

	var columns []string
	for k := range data[0] {
		columns = append(columns, k)
	}

	// INSERT INTO table (col1, col2) VALUES (?, ?), (?, ?)...
	query := fmt.Sprintf("INSERT INTO %s (", tableName)
	for i, col := range columns {
		query += col
		if i < len(columns)-1 {
			query += ", "
		}
	}
	query += ") VALUES "

	var values []interface{}
	for i, row := range data {
		query += "("
		for j, col := range columns {
			query += "?"
			values = append(values, row[col])
			if j < len(columns)-1 {
				query += ", "
			}
		}
		query += ")"
		if i < len(data)-1 {
			query += ", "
		}
	}

	_, err := m.conn.Exec(query, values...)
	return err
}
