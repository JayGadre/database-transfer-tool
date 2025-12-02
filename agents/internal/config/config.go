package config

import (
	"os"
)

type Config struct {
	AgentName    string
	BackendURL   string
	AgentHost    string
	AgentPort    string
}

func LoadConfig() *Config {
	return &Config{
		AgentName:    getEnv("AGENT_NAME", "agent-1"),
		BackendURL:   getEnv("BACKEND_URL", "http://127.0.0.1:8000/api/v1"),
		AgentHost:    getEnv("AGENT_HOST", "localhost"),
		AgentPort:    getEnv("AGENT_PORT", "8080"),
	}
}

func getEnv(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok {
		return value
	}
	return fallback
}
