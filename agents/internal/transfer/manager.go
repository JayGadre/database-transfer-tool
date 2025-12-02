package transfer

import (
	"agents/internal/api"
	"agents/internal/db"
	"log"
	"time"
)

type Manager struct {
	client *api.Client
	db     db.Database
}

func NewManager(client *api.Client, db db.Database) *Manager {
	return &Manager{
		client: client,
		db:     db,
	}
}

func (m *Manager) StartJob(job api.JobResponse) {
	log.Printf("========== STARTING TRANSFER JOB #%d ==========", job.ID)
	log.Printf("Source: %s, Dest: %s", job.SourceConfig["type"], job.DestConfig["type"])
	log.Printf("Tables: %v", job.Tables)
	
	// update status to in_progress
	log.Printf("Updating job status to in_progress...")
	if err := m.client.UpdateJobStatus(job.ID, "in_progress"); err != nil {
		log.Printf("ERROR: Failed to update status: %v", err)
	}

	// 1. Connect to Source
	log.Printf("Getting source connector...")
	sourceConnector, err := db.GetConnector(job.SourceConfig["type"].(string))
	if err != nil {
		log.Printf("ERROR: Failed to get source connector: %v", err)
		m.client.UpdateJobStatus(job.ID, "failed")
		return
	}
	log.Printf("Connecting to source database...")
	if err := sourceConnector.Connect(job.SourceConfig); err != nil {
		log.Printf("ERROR: Failed to connect to source: %v", err)
		m.client.UpdateJobStatus(job.ID, "failed")
		return
	}
	defer sourceConnector.Close()
	log.Printf("✓ Connected to source successfully")

	// 2. Connect to Destination
	log.Printf("Getting destination connector...")
	destConnector, err := db.GetConnector(job.DestConfig["type"].(string))
	if err != nil {
		log.Printf("ERROR: Failed to get dest connector: %v", err)
		m.client.UpdateJobStatus(job.ID, "failed")
		return
	}
	log.Printf("Connecting to destination database...")
	if err := destConnector.Connect(job.DestConfig); err != nil {
		log.Printf("ERROR: Failed to connect to dest: %v", err)
		m.client.UpdateJobStatus(job.ID, "failed")
		return
	}
	defer destConnector.Close()
	log.Printf("✓ Connected to destination successfully")

	// 3. Transfer Data
	totalRows := 0 
	processedRows := 0
	
	for _, table := range job.Tables {
		log.Printf("------ Transferring table: %s ------", table)
		
		// a. Get Schema
		log.Printf("Fetching schema for table %s...", table)
		schema, err := sourceConnector.GetSchema(table)
		if err != nil {
			log.Printf("ERROR: Failed to get schema for table %s: %v", table, err)
			continue
		}
		log.Printf("✓ Schema fetched. Columns: %d", len(schema.Columns))
		
		// b. Create Table in Dest
		log.Printf("Creating table %s in destination...", table)
		if err := destConnector.CreateTable(schema); err != nil {
			log.Printf("ERROR: Failed to create table %s in dest: %v", table, err)
			continue
		}
		log.Printf("✓ Table %s created in destination", table)
		
		// c. Transfer Data in Chunks
		offset := 0
		limit := 100 // Chunk size
		chunkNum := 0
		for {
			chunkNum++
			log.Printf("Exporting chunk #%d (offset=%d, limit=%d)...", chunkNum, offset, limit)
			data, err := sourceConnector.ExportChunk(table, offset, limit)
			if err != nil {
				log.Printf("ERROR: Failed to export chunk for table %s: %v", table, err)
				break
			}
			log.Printf("✓ Exported %d rows", len(data))
			
			if len(data) == 0 {
				log.Printf("No more data to transfer for table %s", table)
				break
			}
			
			log.Printf("Importing %d rows into destination...", len(data))
			if err := destConnector.ImportChunk(table, data); err != nil {
				log.Printf("ERROR: Failed to import chunk for table %s: %v", table, err)
				break
			}
			log.Printf("✓ Imported %d rows successfully", len(data))
			
			processedRows += len(data)
			totalRows += len(data) 
			offset += limit
			
			// Update progress
			log.Printf("Updating progress: %d/%d rows", processedRows, totalRows)
			m.client.UpdateJobProgress(job.ID, totalRows, processedRows)
		}
		log.Printf("✓ Table %s transfer complete. Total rows: %d", table, processedRows)
	}

	log.Printf("Updating job status to completed...")
	m.client.UpdateJobStatus(job.ID, "completed")
	log.Printf("========== JOB #%d COMPLETED ========== Total rows transferred: %d", job.ID, totalRows)
}

func (m *Manager) PollForJobs() {
	ticker := time.NewTicker(5 * time.Second)
	for range ticker.C {
		jobs, err := m.client.GetPendingJobs()
		if err != nil {
			log.Printf("Error polling jobs: %v", err)
			continue
		}
		for _, job := range jobs {
			go m.StartJob(job)
		}
	}
}
