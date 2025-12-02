package version

import (
	"fmt"
	"runtime"
	"time"
)

const (
	// Version is the semantic version of the agent
	Version = "1.0.0"
	
	// AppName is the application name
	AppName = "Database Transfer Agent"
)

var (
	// BuildTime is set during build via ldflags
	BuildTime = "dev"
	
	// GitCommit is set during build via ldflags
	GitCommit = "unknown"
)

// Info represents version information
type Info struct {
	Version   string `json:"version"`
	AppName   string `json:"app_name"`
	BuildTime string `json:"build_time"`
	GitCommit string `json:"git_commit"`
	GoVersion string `json:"go_version"`
	Platform  string `json:"platform"`
	Arch      string `json:"arch"`
}

// GetVersion returns the version string
func GetVersion() string {
	return Version
}

// GetAppName returns the application name
func GetAppName() string {
	return AppName
}

// GetInfo returns comprehensive version information
func GetInfo() Info {
	return Info{
		Version:   Version,
		AppName:   AppName,
		BuildTime: BuildTime,
		GitCommit: GitCommit,
		GoVersion: runtime.Version(),
		Platform:  runtime.GOOS,
		Arch:      runtime.GOARCH,
	}
}

// GetFullVersion returns a formatted version string with build info
func GetFullVersion() string {
	if BuildTime == "dev" {
		return fmt.Sprintf("%s v%s (dev)", AppName, Version)
	}
	return fmt.Sprintf("%s v%s (built %s)", AppName, Version, BuildTime)
}

// GetBuildDate returns the build date as a time.Time
func GetBuildDate() (time.Time, error) {
	if BuildTime == "dev" {
		return time.Now(), nil
	}
	return time.Parse(time.RFC3339, BuildTime)
}
