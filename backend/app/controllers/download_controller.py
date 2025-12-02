from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from pathlib import Path
import os
import json
from typing import Dict, List

router = APIRouter()

# Base path for downloads
DOWNLOADS_BASE = Path(__file__).parent.parent.parent / "downloads" / "agents"

@router.get("/agent/latest")
async def get_latest_version():
    """
    Get information about the latest agent version
    """
    latest_file = DOWNLOADS_BASE.parent / "latest.json"
    
    if not latest_file.exists():
        raise HTTPException(status_code=404, detail="No agent versions available")
    
    try:
        with open(latest_file, 'r') as f:
            latest_info = json.load(f)
        return latest_info
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading version info: {str(e)}")

@router.get("/agent/platforms")
async def get_available_platforms():
    """
    Get list of available platforms for the latest version
    """
    latest_file = DOWNLOADS_BASE.parent / "latest.json"
    
    if not latest_file.exists():
        raise HTTPException(status_code=404, detail="No agent versions available")
    
    try:
        with open(latest_file, 'r') as f:
            latest_info = json.load(f)
        
        version = latest_info.get("version")
        version_dir = DOWNLOADS_BASE / f"v{version}"
        metadata_file = version_dir / "metadata.json"
        
        if not metadata_file.exists():
            raise HTTPException(status_code=404, detail="Metadata not found")
        
        with open(metadata_file, 'r') as f:
            metadata = json.load(f)
        
        platforms = []
        for platform in metadata.get("platforms", []):
            platforms.append({
                "name": platform["name"],
                "filename": platform["filename"],
                "size": platform["size"],
                "size_mb": round(platform["size"] / (1024 * 1024), 2),
                "sha256": platform["sha256"]
            })
        
        return {
            "version": version,
            "platforms": platforms
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading platform info: {str(e)}")

@router.get("/agent/{version}/{platform}")
async def download_agent(version: str, platform: str):
    """
    Download agent binary for a specific version and platform
    
    Args:
        version: Version string (e.g., "1.0.0")
        platform: Platform string (e.g., "windows-amd64", "linux-amd64", "darwin-amd64", "darwin-arm64")
    """
    # Construct file path
    version_dir = DOWNLOADS_BASE / f"v{version}"
    
    if not version_dir.exists():
        raise HTTPException(status_code=404, detail=f"Version {version} not found")
    
    # Read metadata to get correct filename
    metadata_file = version_dir / "metadata.json"
    if not metadata_file.exists():
        raise HTTPException(status_code=404, detail="Version metadata not found")
    
    try:
        with open(metadata_file, 'r') as f:
            metadata = json.load(f)
        
        # Find the platform
        platform_info = None
        for p in metadata.get("platforms", []):
            if platform in p["name"]:
                platform_info = p
                break
        
        if not platform_info:
            raise HTTPException(status_code=404, detail=f"Platform {platform} not found for version {version}")
        
        file_path = version_dir / platform_info["filename"]
        
        if not file_path.exists():
            raise HTTPException(status_code=404, detail=f"Agent binary not found")
        
        # Determine media type
        media_type = "application/octet-stream"
        
        return FileResponse(
            path=str(file_path),
            media_type=media_type,
            filename=platform_info["filename"],
            headers={
                "X-SHA256": platform_info["sha256"],
                "X-File-Size": str(platform_info["size"])
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error downloading agent: {str(e)}")

@router.get("/agent/{version}/{platform}/checksum")
async def get_checksum(version: str, platform: str):
    """
    Get SHA256 checksum for a specific version and platform
    """
    version_dir = DOWNLOADS_BASE / f"v{version}"
    metadata_file = version_dir / "metadata.json"
    
    if not metadata_file.exists():
        raise HTTPException(status_code=404, detail="Version metadata not found")
    
    try:
        with open(metadata_file, 'r') as f:
            metadata = json.load(f)
        
        for p in metadata.get("platforms", []):
            if platform in p["name"]:
                return {
                    "platform": p["name"],
                    "filename": p["filename"],
                    "sha256": p["sha256"]
                }
        
        raise HTTPException(status_code=404, detail=f"Platform {platform} not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading checksum: {str(e)}")

@router.get("/agent/versions")
async def list_versions():
    """
    List all available agent versions
    """
    if not DOWNLOADS_BASE.exists():
        return {"versions": []}
    
    versions = []
    for version_dir in DOWNLOADS_BASE.iterdir():
        if version_dir.is_dir() and version_dir.name.startswith("v"):
            metadata_file = version_dir / "metadata.json"
            if metadata_file.exists():
                try:
                    with open(metadata_file, 'r') as f:
                        metadata = json.load(f)
                    versions.append({
                        "version": metadata["version"],
                        "build_time": metadata["build_time"],
                        "platforms": [p["name"] for p in metadata.get("platforms", [])]
                    })
                except:
                    continue
    
    # Sort by version (newest first)
    versions.sort(key=lambda x: x["version"], reverse=True)
    
    return {"versions": versions}
