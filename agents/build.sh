#!/bin/bash

# Database Transfer Agent Build Script
# Builds the agent for multiple platforms and creates distribution packages

set -e

VERSION="${1:-1.0.0}"
OUTPUT_DIR="../backend/downloads/agents"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================"
echo "Database Transfer Agent Build Script"
echo "Version: $VERSION"
echo -e "========================================${NC}"

# Build timestamp
BUILD_TIME=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# Get git commit (if available)
GIT_COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")

# Create output directory
VERSION_DIR="$OUTPUT_DIR/v$VERSION"
mkdir -p "$VERSION_DIR"

echo -e "\n${CYAN}Output directory: $VERSION_DIR${NC}"

# Build configurations
declare -a PLATFORMS=("windows/amd64" "linux/amd64" "darwin/amd64" "darwin/arm64")
declare -a FILENAMES=("agent-windows-amd64.exe" "agent-linux-amd64" "agent-darwin-amd64" "agent-darwin-arm64")

# Build flags with version info
LDFLAGS="-X agents/internal/version.BuildTime=$BUILD_TIME -X agents/internal/version.GitCommit=$GIT_COMMIT -s -w"

# Track build results
SUCCESS_COUNT=0
TOTAL_COUNT=${#PLATFORMS[@]}

# Build metadata
METADATA_PLATFORMS="[]"

for i in "${!PLATFORMS[@]}"; do
    PLATFORM="${PLATFORMS[$i]}"
    FILENAME="${FILENAMES[$i]}"
    OUTPUT_PATH="$VERSION_DIR/$FILENAME"
    
    IFS='/' read -r GOOS GOARCH <<< "$PLATFORM"
    
    echo -e "\n${CYAN}Building for $PLATFORM...${NC}"
    
    export GOOS
    export GOARCH
    export CGO_ENABLED=0
    
    if go build -ldflags "$LDFLAGS" -o "$OUTPUT_PATH" .; then
        FILE_SIZE=$(stat -f%z "$OUTPUT_PATH" 2>/dev/null || stat -c%s "$OUTPUT_PATH" 2>/dev/null)
        FILE_SIZE_MB=$(echo "scale=2; $FILE_SIZE / 1048576" | bc)
        
        echo -e "  ${GREEN}✓ Built successfully ($FILE_SIZE_MB MB)${NC}"
        
        # Generate SHA256 checksum
        if command -v sha256sum &> /dev/null; then
            HASH=$(sha256sum "$OUTPUT_PATH" | awk '{print $1}')
        elif command -v shasum &> /dev/null; then
            HASH=$(shasum -a 256 "$OUTPUT_PATH" | awk '{print $1}')
        else
            echo -e "  ${RED}✗ sha256sum/shasum not found, skipping checksum${NC}"
            HASH="unavailable"
        fi
        
        if [ "$HASH" != "unavailable" ]; then
            echo "$HASH  $FILENAME" > "$OUTPUT_PATH.sha256"
            echo -e "  ${GREEN}✓ SHA256: $HASH${NC}"
        fi
        
        # Make executable on Unix platforms
        if [[ "$FILENAME" != *.exe ]]; then
            chmod +x "$OUTPUT_PATH"
        fi
        
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    else
        echo -e "  ${RED}✗ Build failed${NC}"
    fi
done

# Create metadata.json using Python (more portable than jq)
python3 -c "
import json
import os
import hashlib

metadata = {
    'version': '$VERSION',
    'build_time': '$BUILD_TIME',
    'git_commit': '$GIT_COMMIT',
    'platforms': []
}

filenames = ['${FILENAMES[0]}', '${FILENAMES[1]}', '${FILENAMES[2]}', '${FILENAMES[3]}']
platforms = ['${PLATFORMS[0]}', '${PLATFORMS[1]}', '${PLATFORMS[2]}', '${PLATFORMS[3]}']

for i, filename in enumerate(filenames):
    filepath = os.path.join('$VERSION_DIR', filename)
    if os.path.exists(filepath):
        size = os.path.getsize(filepath)
        
        # Read SHA256 from file
        sha256_file = filepath + '.sha256'
        if os.path.exists(sha256_file):
            with open(sha256_file, 'r') as f:
                sha256 = f.read().split()[0]
        else:
            sha256 = 'unavailable'
        
        metadata['platforms'].append({
            'name': platforms[i],
            'filename': filename,
            'size': size,
            'sha256': sha256
        })

with open('$VERSION_DIR/metadata.json', 'w') as f:
    json.dump(metadata, f, indent=2)

# Create/update latest.json
latest_info = {
    'version': '$VERSION',
    'build_time': '$BUILD_TIME',
    'download_url_template': '/api/v1/downloads/agent/$VERSION/{platform}',
    'platforms': [p['name'] for p in metadata['platforms']]
}

with open('$OUTPUT_DIR/latest.json', 'w') as f:
    json.dump(latest_info, f, indent=2)
"

echo -e "\n${GREEN}✓ Created metadata.json${NC}"
echo -e "${GREEN}✓ Updated latest.json${NC}"

# Summary
echo -e "\n${CYAN}========================================"
echo "Build Summary"
echo -e "========================================${NC}"

echo -e "Successful builds: $SUCCESS_COUNT / $TOTAL_COUNT"

if [ $SUCCESS_COUNT -eq $TOTAL_COUNT ]; then
    echo -e "\n${GREEN}✓ All builds completed successfully!${NC}"
    echo -e "${CYAN}Build artifacts are in: $VERSION_DIR${NC}"
    exit 0
else
    echo -e "\n${RED}✗ Some builds failed${NC}"
    exit 1
fi
