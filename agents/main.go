package main

import (
	"agents/internal/api"
	"agents/internal/config"
	"agents/internal/db"
	"agents/internal/transfer"
	"agents/internal/version"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"
)

func main() {
	fmt.Println("========================================")
	fmt.Println(version.GetFullVersion())
	fmt.Println("========================================")

	cfg := config.LoadConfig()
	client := api.NewClient(cfg)
	
	// Register Agent
	port, _ := strconv.Atoi(cfg.AgentPort)
	err := client.Register(cfg.AgentName, cfg.AgentHost, port)
	if err != nil {
		log.Printf("Warning: Failed to register agent: %v", err)
	} else {
		fmt.Println("Agent registered successfully")
	}

	// Start Heartbeat
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		for range ticker.C {
			if err := client.SendHeartbeat(cfg.AgentName); err != nil {
				log.Printf("Heartbeat failed: %v", err)
			}
		}
	}()

	// Initialize Transfer Manager
	// For now using Postgres connector as default placeholder, actual connections are dynamic
	dbConnector := &db.PostgresConnector{}
	transferManager := transfer.NewManager(client, dbConnector)
	go transferManager.PollForJobs()

	// Basic health check endpoint
	http.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintf(w, "Agent is healthy")
	})

	// Version endpoint
	http.HandleFunc("GET /version", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, version.GetInfo())
	})

	http.HandleFunc("POST /validate-connection", func(w http.ResponseWriter, r *http.Request) {
		var req ConnectionRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		connector, err := db.GetConnector(req.Type)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		if err := connector.Connect(req.Config); err != nil {
			http.Error(w, fmt.Sprintf("Connection failed: %v", err), http.StatusInternalServerError)
			return
		}
		defer connector.Close()

		writeJSON(w, map[string]string{"status": "connected"})
	})

	http.HandleFunc("POST /databases", func(w http.ResponseWriter, r *http.Request) {
		var req ConnectionRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		connector, err := db.GetConnector(req.Type)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		if err := connector.Connect(req.Config); err != nil {
			http.Error(w, fmt.Sprintf("Connection failed: %v", err), http.StatusInternalServerError)
			return
		}
		defer connector.Close()

		dbs, err := connector.ListDatabases()
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		writeJSON(w, dbs)
	})

	http.HandleFunc("POST /tables", func(w http.ResponseWriter, r *http.Request) {
		var req ConnectionRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		connector, err := db.GetConnector(req.Type)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		// Connect to the specific DB if provided in config, or use the one in config
		if err := connector.Connect(req.Config); err != nil {
			http.Error(w, fmt.Sprintf("Connection failed: %v", err), http.StatusInternalServerError)
			return
		}
		defer connector.Close()

		tables, err := connector.ListTables(req.DbName)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		writeJSON(w, tables)
	})

	fmt.Printf("Agent listening on port %s\n", cfg.AgentPort)
	if err := http.ListenAndServe(":"+cfg.AgentPort, nil); err != nil {
		log.Fatalf("Failed to start agent: %v", err)
	}
}

type ConnectionRequest struct {
	Type   string                 `json:"type"`
	Config map[string]interface{} `json:"config"`
	DbName string                 `json:"db_name"`
}

func writeJSON(w http.ResponseWriter, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(v); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
	}
}
