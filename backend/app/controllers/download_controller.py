from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from pathlib import Path
import os
import json
from typing import Dict, List

router = APIRouter()

# Base path for downloads
DOWNLOADS_BASE = Path(__file__).parent.parent.parent / "downloads" / "agents"


def _find_latest_json() -> Path | None:
    """Look for latest.json either in downloads/ or downloads/agents/"""
    candidates = [
        DOWNLOADS_BASE.parent / "latest.json",
        DOWNLOADS_BASE / "latest.json",
    ]
    for c in candidates:
        if c.exists():
            return c
    return None


def _read_json(path: Path) -> dict:
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def _read_sha_for_file(file_path: Path) -> str | None:
    sha_file = file_path.with_suffix(file_path.suffix + '.sha256')
    if sha_file.exists():
        try:
            with open(sha_file, 'r', encoding='utf-8') as f:
                return f.read().strip()
        except Exception:
            return None
    # try sibling .sha256 with full name
    other = file_path.parent / (file_path.name + '.sha256')
    if other.exists():
        try:
            with open(other, 'r', encoding='utf-8') as f:
                return f.read().strip()
        except Exception:
            return None
    return None

@router.get("/agent/latest")
async def get_latest_version():
    """
    Get information about the latest agent version
    """
    latest_file = _find_latest_json()

    if not latest_file:
        # fallback: if there's a metadata.json at downloads/agents, return that
        fallback = DOWNLOADS_BASE / 'metadata.json'
        if fallback.exists():
            try:
                return _read_json(fallback)
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Error reading version info: {str(e)}")

        raise HTTPException(status_code=404, detail="No agent versions available")

    try:
        latest_info = _read_json(latest_file)
        return latest_info
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading version info: {str(e)}")

@router.get("/agent/platforms")
async def get_available_platforms():
    """
    Get list of available platforms for the latest version
    """
    latest_file = _find_latest_json()

    if latest_file:
        try:
            latest_info = _read_json(latest_file)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error reading version info: {str(e)}")
        version = latest_info.get("version")
        version_dir = DOWNLOADS_BASE / f"v{version}"
    else:
        # if there is no latest.json, try metadata.json in agents folder
        metadata_root = DOWNLOADS_BASE / 'metadata.json'
        if metadata_root.exists():
            try:
                meta = _read_json(metadata_root)
                version = meta.get('version')
                version_dir = DOWNLOADS_BASE
                latest_info = {"version": version}
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Error reading metadata: {str(e)}")
        else:
            # fall back to scanning the agents folder for version directories or files
            # If no versions, return empty
            if not DOWNLOADS_BASE.exists():
                return {"version": None, "platforms": []}
            # list single-file platforms in root
            files = [p for p in DOWNLOADS_BASE.iterdir() if p.is_file() and p.suffix.lower() in ['.exe','.zip','.tar.gz','.tar']]
            platforms = []
            for f in files:
                size = f.stat().st_size
                platforms.append({
                    "name": f.name,
                    "filename": f.name,
                    "size": size,
                    "size_mb": round(size / (1024 * 1024), 2),
                    "sha256": _read_sha_for_file(f)
                })
            return {"version": None, "platforms": platforms}

    # Now try to read metadata from version_dir or its metadata.json
    metadata_file = version_dir / "metadata.json"
    if not metadata_file.exists():
        # try fallback metadata at agents root (downloads/agents/metadata.json)
        alt_metadata = DOWNLOADS_BASE / 'metadata.json'
        if alt_metadata.exists():
            metadata_file = alt_metadata
        else:
            # If version_dir is a directory but no metadata, scan for files
            if version_dir.exists() and version_dir.is_dir():
                files = [p for p in version_dir.iterdir() if p.is_file() and p.suffix.lower() in ['.exe','.zip','.tar.gz','.tar']]
                platforms = []
                for f in files:
                    size = f.stat().st_size
                    platforms.append({
                        "name": f.name,
                        "filename": f.name,
                        "size": size,
                        "size_mb": round(size / (1024 * 1024), 2),
                        "sha256": _read_sha_for_file(f)
                    })
                return {"version": version, "platforms": platforms}
            raise HTTPException(status_code=404, detail="Metadata not found")

    try:
        metadata = _read_json(metadata_file)
        platforms = []
        for platform in metadata.get("platforms", []):
            platforms.append({
                "name": platform["name"],
                "filename": platform["filename"],
                "size": platform.get("size"),
                "size_mb": round(platform.get("size", 0) / (1024 * 1024), 2) if platform.get("size") else None,
                "sha256": platform.get("sha256")
            })

        return {"version": version, "platforms": platforms}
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
    # Construct file path (support both v{version} directories and flat files)
    version_dir = DOWNLOADS_BASE / f"v{version}"

    # If a v{version} directory exists, try to use its metadata
    if version_dir.exists() and version_dir.is_dir():
        metadata_file = version_dir / "metadata.json"
        if metadata_file.exists():
            try:
                metadata = _read_json(metadata_file)
                platform_info = None
                for p in metadata.get("platforms", []):
                    if platform in p.get("name", "") or platform == p.get("filename"):
                        platform_info = p
                        break
                if not platform_info:
                    raise HTTPException(status_code=404, detail=f"Platform {platform} not found for version {version}")
                file_path = version_dir / platform_info["filename"]
                if not file_path.exists():
                    raise HTTPException(status_code=404, detail=f"Agent binary not found")
                media_type = "application/octet-stream"
                return FileResponse(path=str(file_path), media_type=media_type, filename=platform_info["filename"], headers={"X-SHA256": platform_info.get("sha256"), "X-File-Size": str(platform_info.get("size"))})
            except HTTPException:
                raise
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Error downloading agent: {str(e)}")
        else:
            # If v{version} dir exists but has no metadata, try agents root metadata
            alt_metadata = DOWNLOADS_BASE / 'metadata.json'
            if alt_metadata.exists():
                try:
                    metadata = _read_json(alt_metadata)
                    platform_info = None
                    for p in metadata.get("platforms", []):
                        if platform in p.get("name", "") or platform == p.get("filename"):
                            platform_info = p
                            break
                    if not platform_info:
                        raise HTTPException(status_code=404, detail=f"Platform {platform} not found for version {version}")
                    file_path = DOWNLOADS_BASE / platform_info["filename"]
                    if not file_path.exists():
                        raise HTTPException(status_code=404, detail=f"Agent binary not found")
                    return FileResponse(path=str(file_path), media_type="application/octet-stream", filename=file_path.name, headers={"X-SHA256": platform_info.get("sha256"), "X-File-Size": str(platform_info.get("size"))})
                except HTTPException:
                    raise
                except Exception as e:
                    raise HTTPException(status_code=500, detail=f"Error downloading agent: {str(e)}")

    # Fall back: try to find a file matching platform in DOWNLOADS_BASE (flat layout)
    candidate = DOWNLOADS_BASE / platform
    if candidate.exists() and candidate.is_file():
        sha = _read_sha_for_file(candidate)
        return FileResponse(path=str(candidate), media_type="application/octet-stream", filename=candidate.name, headers={"X-SHA256": sha or "", "X-File-Size": str(candidate.stat().st_size)})

    # Another fallback: if platform is a substring of a filename in root
    for f in DOWNLOADS_BASE.iterdir():
        if f.is_file() and platform in f.name:
            sha = _read_sha_for_file(f)
            return FileResponse(path=str(f), media_type="application/octet-stream", filename=f.name, headers={"X-SHA256": sha or "", "X-File-Size": str(f.stat().st_size)})

    raise HTTPException(status_code=404, detail=f"Version {version} or platform {platform} not found")

@router.get("/agent/{version}/{platform}/checksum")
async def get_checksum(version: str, platform: str):
    """
    Get SHA256 checksum for a specific version and platform
    """
    version_dir = DOWNLOADS_BASE / f"v{version}"
    metadata_file = version_dir / "metadata.json"
    if not metadata_file.exists():
        # fallback to agents root metadata
        alt_metadata = DOWNLOADS_BASE / 'metadata.json'
        if alt_metadata.exists():
            metadata_file = alt_metadata
        else:
            raise HTTPException(status_code=404, detail="Version metadata not found")
    
    try:
        metadata = _read_json(metadata_file)
        for p in metadata.get("platforms", []):
            if platform in p.get("name", "") or platform == p.get("filename"):
                return {"platform": p.get("name"), "filename": p.get("filename"), "sha256": p.get("sha256")}
        raise HTTPException(status_code=404, detail=f"Platform {platform} not found")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading checksum: {str(e)}")


@router.get("/agent/file/{filename}")
async def download_file(filename: str):
    """Download a file directly from the agents folder by filename."""
    file_path = DOWNLOADS_BASE / filename
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    sha = _read_sha_for_file(file_path)
    return FileResponse(path=str(file_path), media_type="application/octet-stream", filename=file_path.name, headers={"X-SHA256": sha or "", "X-File-Size": str(file_path.stat().st_size)})


@router.get("/agent/latest/file")
async def download_latest_file():
    """Download the single/latest binary when there's exactly one binary available for latest version.
    This helps when the repository stores the exe directly in `downloads/agents` or a single version dir.
    """
    latest_file = _find_latest_json()
    version = None
    if latest_file:
        try:
            latest_info = _read_json(latest_file)
            version = latest_info.get('version')
        except Exception:
            version = None

    search_dirs = []
    if version:
        search_dirs.append(DOWNLOADS_BASE / f"v{version}")
    search_dirs.append(DOWNLOADS_BASE)

    for d in search_dirs:
        if not d.exists():
            continue
        # collect binaries
        bins = [p for p in d.iterdir() if p.is_file() and p.suffix.lower() in ['.exe', '.zip', '.tar.gz', '.tar']]
        if len(bins) == 1:
            f = bins[0]
            sha = _read_sha_for_file(f)
            return FileResponse(path=str(f), media_type="application/octet-stream", filename=f.name, headers={"X-SHA256": sha or "", "X-File-Size": str(f.stat().st_size)})

    raise HTTPException(status_code=404, detail="No single latest binary found to download")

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
