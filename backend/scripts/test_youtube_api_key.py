#!/usr/bin/env python3
"""YouTube Data API v3 API Key 유효성 검사 스크립트"""
import os
import sys

try:
    import httpx
except ImportError:
    print("httpx가 필요합니다: pip install httpx")
    sys.exit(1)

def validate(api_key: str) -> bool:
    url = "https://www.googleapis.com/youtube/v3/search"
    params = {"part": "snippet", "q": "test", "type": "video", "key": api_key, "maxResults": 1}
    try:
        with httpx.Client(timeout=10.0) as client:
            r = client.get(url, params=params)
            if r.status_code == 200:
                return True
            print(f"HTTP {r.status_code}: {r.text[:200]}")
            return False
    except Exception as e:
        print(f"Error: {e}")
        return False


if __name__ == "__main__":
    key = sys.argv[1].strip() if len(sys.argv) > 1 else os.environ.get("YOUTUBE_API_KEY", "").strip()
    if not key:
        # .env_local 로드 시도
        env_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env_local")
        if os.path.exists(env_path):
            with open(env_path) as f:
                for line in f:
                    if line.startswith("YOUTUBE_API_KEY=") and not line.strip().startswith("#"):
                        key = line.split("=", 1)[1].strip().strip('"').strip("'")
                        break
    if not key:
        print("Usage: python test_youtube_api_key.py <API_KEY>")
        print("   or: YOUTUBE_API_KEY=xxx python test_youtube_api_key.py")
        print("   or: .env_local에 YOUTUBE_API_KEY= 설정 후 실행")
        sys.exit(2)
    print("YouTube API Key 검증 중...")
    if validate(key):
        print("✅ 성공: API Key가 유효합니다.")
        sys.exit(0)
    else:
        print("❌ 실패: API Key가 유효하지 않거나 YouTube Data API v3가 활성화되지 않았습니다.")
        sys.exit(1)
