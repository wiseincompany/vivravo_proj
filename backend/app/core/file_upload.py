"""파일 업로드 유틸리티"""
import os
import uuid
from pathlib import Path
from typing import Optional
from fastapi import UploadFile
import aiofiles

# 현재 파일의 위치를 기준으로 backend 디렉토리 찾기
BACKEND_DIR = Path(__file__).parent.parent.parent

# 업로드 디렉토리 경로 (backend 디렉토리 기준)
UPLOAD_DIR = BACKEND_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# 각 타입별 서브 디렉토리
THUMBNAIL_DIR = UPLOAD_DIR / "thumbnails"
AUDIO_DIR = UPLOAD_DIR / "audio"
VIDEO_DIR = UPLOAD_DIR / "video"
EPISODE_DIR = UPLOAD_DIR / "episodes"

# 디렉토리 생성
for dir_path in [THUMBNAIL_DIR, AUDIO_DIR, VIDEO_DIR, EPISODE_DIR]:
    dir_path.mkdir(parents=True, exist_ok=True)


def get_file_extension(filename: str) -> str:
    """파일 확장자 추출"""
    return Path(filename).suffix.lower()


def generate_unique_filename(original_filename: str, prefix: str = "") -> str:
    """고유한 파일명 생성"""
    ext = get_file_extension(original_filename)
    unique_id = str(uuid.uuid4())
    if prefix:
        return f"{prefix}_{unique_id}{ext}"
    return f"{unique_id}{ext}"


async def save_upload_file(
    file: UploadFile,
    subdirectory: str,
    prefix: str = "",
    max_size_mb: int = 10
) -> str:
    """
    업로드된 파일을 저장하고 URL 경로 반환
    
    Args:
        file: 업로드된 파일
        subdirectory: 서브 디렉토리 이름 (thumbnails, audio, video, episodes)
        prefix: 파일명 접두사
        max_size_mb: 최대 파일 크기 (MB)
    
    Returns:
        저장된 파일의 URL 경로 (예: /uploads/thumbnails/xxx.jpg)
    """
    # 파일 크기 검증
    file_content = await file.read()
    file_size_mb = len(file_content) / (1024 * 1024)
    
    if file_size_mb > max_size_mb:
        raise ValueError(f"파일 크기가 {max_size_mb}MB를 초과합니다. (현재: {file_size_mb:.2f}MB)")
    
    # 파일명 생성
    filename = generate_unique_filename(file.filename or "file", prefix)
    
    # 저장 경로 결정
    if subdirectory == "thumbnails":
        save_dir = THUMBNAIL_DIR
    elif subdirectory == "audio":
        save_dir = AUDIO_DIR
    elif subdirectory == "video":
        save_dir = VIDEO_DIR
    elif subdirectory == "episodes":
        save_dir = EPISODE_DIR
    else:
        save_dir = UPLOAD_DIR
    
    file_path = save_dir / filename
    
    # 파일 저장
    await file.seek(0)  # 파일 포인터를 처음으로 이동
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(file_content)
    
    # URL 경로 반환 (프론트엔드에서 접근 가능한 경로)
    return f"/uploads/{subdirectory}/{filename}"


def delete_file(file_url: Optional[str]) -> bool:
    """
    파일 삭제
    
    Args:
        file_url: 삭제할 파일의 URL 경로 (예: /uploads/thumbnails/xxx.jpg)
    
    Returns:
        삭제 성공 여부
    """
    if not file_url:
        return False
    
    try:
        # URL 경로를 실제 파일 경로로 변환
        file_path = Path(file_url.lstrip("/"))
        if file_path.exists():
            file_path.unlink()
            return True
    except Exception as e:
        print(f"파일 삭제 실패: {e}")
        return False
    
    return False
