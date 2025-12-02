package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"agents/internal/config"
)

type Client struct {
	BaseURL string
	Client  *http.Client
}

func NewClient(cfg *config.Config) *Client {
	return &Client{
		BaseURL: cfg.BackendURL,
		Client:  &http.Client{},
	}
}

func (c *Client) Register(name, host string, port int) error {
	data := map[string]interface{}{
		"name": name,
		"host": host,
		"port": port,
	}
	jsonData, err := json.Marshal(data)
	if err != nil {
		return err
	}

	resp, err := c.Client.Post(c.BaseURL+"/agents/register", "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to register agent: %s", resp.Status)
	}
	return nil
}

func (c *Client) SendHeartbeat(name string) error {
	resp, err := c.Client.Post(fmt.Sprintf("%s/agents/%s/heartbeat", c.BaseURL, name), "application/json", nil)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("heartbeat failed: %s", resp.Status)
	}
	return nil
}

type JobResponse struct {
	ID           int                    `json:"id"`
	SourceConfig map[string]interface{} `json:"source_db_config"`
	DestConfig   map[string]interface{} `json:"destination_db_config"`
	Tables       []string               `json:"tables"`
	Status       string                 `json:"status"`
}

func (c *Client) GetPendingJobs() ([]JobResponse, error) {
	resp, err := c.Client.Get(c.BaseURL + "/transfers")
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("failed to list jobs: %s", resp.Status)
	}

	var allJobs []JobResponse
	if err := json.NewDecoder(resp.Body).Decode(&allJobs); err != nil {
		return nil, err
	}

	var pending []JobResponse
	for _, j := range allJobs {
		if j.Status == "pending" {
			pending = append(pending, j)
		}
	}
	return pending, nil
}

func (c *Client) UpdateJobStatus(jobID int, status string) error {
	data := map[string]interface{}{
		"status": status,
	}
	jsonData, err := json.Marshal(data)
	if err != nil {
		return err
	}

	resp, err := c.Client.Post(fmt.Sprintf("%s/transfers/%d/progress", c.BaseURL, jobID), "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to update status: %s", resp.Status)
	}
	return nil
}

func (c *Client) UpdateJobProgress(jobID int, total, processed int) error {
	data := map[string]interface{}{
		"total_rows":     total,
		"processed_rows": processed,
	}
	jsonData, err := json.Marshal(data)
	if err != nil {
		return err
	}

	resp, err := c.Client.Post(fmt.Sprintf("%s/transfers/%d/progress", c.BaseURL, jobID), "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to update progress: %s", resp.Status)
	}
	return nil
}
