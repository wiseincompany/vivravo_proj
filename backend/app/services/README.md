# AI Video Service

AWS Bedrock을 사용하여 텍스트+이미지로부터 숏폼 영상을 생성하는 서비스입니다.

## 기능

1. **S3 이미지 다운로드**: S3에 업로드된 이미지를 가져옵니다.
2. **Bedrock 모델 호출**: Amazon Nova Reel 또는 Stable Video Diffusion 모델을 사용합니다.
3. **비디오 생성**: 텍스트 프롬프트와 이미지를 조합하여 숏폼 영상을 생성합니다.
4. **S3 업로드**: 생성된 비디오를 S3에 업로드하고 URL을 반환합니다.
5. **AI Job 추적**: 데이터베이스의 AI_Job 테이블에 작업 상태를 기록합니다.

## 지원 모델

### Amazon Nova Reel
- **Model ID**: `amazon.nova-reel-v1:0`
- **특징**: 텍스트와 이미지를 모두 입력으로 받을 수 있음
- **비율**: 9:16 (세로형 숏폼)
- **길이**: 5초 (기본값)

### Stable Video Diffusion
- **Model ID**: `stability.stable-video-diffusion-xl:1`
- **특징**: 주로 이미지 입력을 받지만 텍스트로 스타일 지정 가능
- **비율**: 16:9 또는 9:16 (설정 가능)
- **길이**: 5초 (기본값)

## 사용 방법

### 1. 서비스 인스턴스 생성

```python
from app.services.ai_video import get_ai_video_service
from app.core.database import get_db

# 싱글톤 인스턴스 가져오기
ai_video_service = get_ai_video_service()

# 또는 직접 인스턴스 생성
from app.services.ai_video import AIVideoService
service = AIVideoService()
```

### 2. AI Job 생성 (데이터베이스에 먼저 생성)

```python
from app.models.ai_job import AIJob, AIJobType, AIJobStatus
from sqlalchemy.ext.asyncio import AsyncSession

# AI Job 생성
ai_job = AIJob(
    user_id=user_id,
    job_type=AIJobType.TEXT_TO_VIDEO,
    input_text=text_prompt,
    input_metadata={"image_url": image_s3_url},
    status=AIJobStatus.PENDING,
)
db.add(ai_job)
await db.commit()
await db.refresh(ai_job)
```

### 3. 비디오 생성 요청

```python
# 비디오 생성
result = await ai_video_service.create_video_from_text_and_image(
    db=db,
    ai_job_id=ai_job.id,
    text_prompt="A beautiful sunset over the ocean",
    image_s3_url="s3://vivravo-contents/images/example.jpg",
    model_provider="nova_reel",  # or "stable_video"
    user_id=user_id,
)

# 결과
print(result)
# {
#     "job_id": 1,
#     "status": "completed",
#     "video_url": "s3://vivravo-contents/ai-videos/user_123/job_1_20231201120000.mp4",
#     "progress": 100
# }
```

### 4. 작업 상태 확인

```python
# 작업 상태 확인
status = await ai_video_service.check_job_status(
    db=db,
    ai_job_id=ai_job.id,
)

print(status)
# {
#     "job_id": 1,
#     "status": "completed",
#     "progress": 100,
#     "video_url": "s3://...",
#     "error_message": None
# }
```

## API 엔드포인트 예시

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.ai_video import get_ai_video_service
from app.schemas.ai_job import AIJobCreate, AIJobResponse
from app.models.ai_job import AIJob, AIJobType, AIJobStatus

router = APIRouter()

@router.post("/text-to-video", response_model=AIJobResponse)
async def create_text_to_video(
    job_data: AIJobCreate,
    db: AsyncSession = Depends(get_db),
):
    """텍스트+이미지로부터 비디오 생성"""
    
    # AI Job 생성
    ai_job = AIJob(
        user_id=job_data.user_id,
        job_type=AIJobType.TEXT_TO_VIDEO,
        input_text=job_data.input_text,
        input_metadata=job_data.input_metadata,
        status=AIJobStatus.PENDING,
    )
    db.add(ai_job)
    await db.commit()
    await db.refresh(ai_job)
    
    # 이미지 URL 추출
    image_url = job_data.input_metadata.get("image_url") if job_data.input_metadata else None
    if not image_url:
        raise HTTPException(status_code=400, detail="image_url is required in input_metadata")
    
    # 비디오 생성 서비스 호출
    service = get_ai_video_service()
    try:
        result = await service.create_video_from_text_and_image(
            db=db,
            ai_job_id=ai_job.id,
            text_prompt=job_data.input_text,
            image_s3_url=image_url,
            model_provider=job_data.provider or "nova_reel",
            user_id=job_data.user_id,
        )
        
        # 업데이트된 AI Job 조회
        await db.refresh(ai_job)
        return ai_job
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

## 환경 변수 설정

`.env` 파일에 다음 설정이 필요합니다:

```env
# AWS 설정
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=ap-northeast-2
AWS_S3_BUCKET=vivravo-contents
AWS_S3_BACKUP_BUCKET=vivravo-backups
```

또는 AWS IAM Role을 사용하는 경우 (ECS 배포 시 권장):

```python
# 환경 변수 없이도 작동 (IAM Role 자동 인식)
```

## 에러 처리

서비스는 다음 예외를 발생시킬 수 있습니다:

- `ValueError`: 잘못된 입력 또는 S3 다운로드 실패
- `ClientError`: AWS 서비스 오류
- `NotImplementedError`: 아직 구현되지 않은 기능 (비동기 작업 처리 등)

## 주의사항

1. **모델 API 스펙**: 실제 AWS Bedrock 모델의 API 스펙에 맞게 `_create_nova_reel_request()` 및 `_create_stable_video_request()` 메서드를 조정해야 할 수 있습니다.

2. **비동기 작업**: 일부 모델은 비동기 작업을 반환할 수 있습니다. 현재 구현은 동기 작업을 가정합니다. 비동기 작업은 `check_job_status()` 메서드를 확장하여 처리할 수 있습니다.

3. **비용**: AWS Bedrock 모델 사용 시 비용이 발생합니다. `estimated_cost` 및 `actual_cost` 필드를 활용하여 비용을 추적하세요.

4. **이미지 형식**: 지원되는 이미지 형식은 모델에 따라 다를 수 있습니다. (JPEG, PNG, WebP 등)

5. **비디오 길이**: 현재 기본값은 5초입니다. 모델에 따라 최대 길이가 다를 수 있습니다.

## 향후 개선사항

- [ ] 비동기 작업 처리 (polling)
- [ ] 여러 프레임/프롬프트 지원
- [ ] 비용 추적 자동화
- [ ] 비디오 품질 설정
- [ ] 워터마크 추가
