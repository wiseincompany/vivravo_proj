from fastapi import APIRouter

router = APIRouter()


@router.get("/{episode_id}")
async def get_episode(episode_id: int):
    """에피소드 조회 (추후 구현)"""
    return {"message": f"Get episode {episode_id} - to be implemented"}


@router.get("/content/{content_id}")
async def list_episodes_by_content(content_id: int):
    """콘텐츠의 에피소드 목록 조회 (추후 구현)"""
    return {"message": f"List episodes for content {content_id} - to be implemented"}
