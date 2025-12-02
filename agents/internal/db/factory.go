package db

import (
	"fmt"
)

func GetConnector(dbType string) (Database, error) {
	switch dbType {
	case "postgres":
		return &PostgresConnector{}, nil
	case "mysql":
		return &MySQLConnector{}, nil
	default:
		return nil, fmt.Errorf("unsupported database type: %s", dbType)
	}
}
