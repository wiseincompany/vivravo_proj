import base64
import json
import logging
from datetime import datetime
from typing import Optional
from urllib.parse import urlparse

import boto3
from botocore.exceptions import ClientError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.models.ai_job import AIJob, AIJobStatus, AIJobProvider, AIJobType

logger = logging.getLogger(__name__)


class AIVideoService:
    """AWS Bedrock을 사용한 텍스트+이미지 → 숏폼 영상 생성 서비스"""

    def __init__(self):
        """AWS 클라이언트 초기화"""
        # AWS 자격 증명 설정
        aws_config = {}
        if settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
            aws_config = {
                "aws_access_key_id": settings.AWS_ACCESS_KEY_ID,
                "aws_secret_access_key": settings.AWS_SECRET_ACCESS_KEY,
            }
        
        # Bedrock Runtime 클라이언트
        self.bedrock_runtime = boto3.client(
            "bedrock-runtime",
            region_name=settings.AWS_REGION,
            **aws_config
        )
        
        # S3 클라이언트
        self.s3_client = boto3.client(
            "s3",
            region_name=settings.AWS_REGION,
            **aws_config
        )
        
        self.s3_bucket = settings.AWS_S3_BUCKET
        self.bedrock_region = settings.AWS_REGION

    async def create_video_from_text_and_image(
        self,
        db: AsyncSession,
        ai_job_id: int,
        text_prompt: str,
        image_s3_url: str,
        model_provider: str = "nova_reel",  # "nova_reel" or "stable_video"
        user_id: Optional[int] = None,
    ) -> dict:
        """
        텍스트와 이미지로부터 숏폼 영상 생성
        
        Args:
            db: 데이터베이스 세션
            ai_job_id: AI 작업 ID
            text_prompt: 텍스트 프롬프트
            image_s3_url: S3에 업로드된 이미지 URL
            model_provider: 모델 제공자 ("nova_reel" or "stable_video")
            user_id: 사용자 ID (선택사항)
        
        Returns:
            생성된 작업 정보 딕셔너리
        """
        try:
            # AI Job 조회
            result = await db.execute(
                select(AIJob).where(AIJob.id == ai_job_id)
            )
            ai_job = result.scalar_one_or_none()
            
            if not ai_job:
                raise ValueError(f"AI Job {ai_job_id} not found")
            
            # 작업 상태를 PROCESSING으로 업데이트
            ai_job.status = AIJobStatus.PROCESSING
            ai_job.started_at = datetime.utcnow()
            ai_job.progress_percentage = 10
            await db.commit()
            
            # 1. S3에서 이미지 가져오기
            logger.info(f"Downloading image from S3: {image_s3_url}")
            image_data = await self._download_image_from_s3(image_s3_url)
            ai_job.progress_percentage = 30
            await db.commit()
            
            # 2. 모델에 따라 요청 바디 생성
            if model_provider.lower() == "nova_reel":
                request_body = self._create_nova_reel_request(
                    text_prompt=text_prompt,
                    image_data=image_data,
                    image_url=image_s3_url
                )
                model_id = "amazon.nova-reel-v1:0"
                provider = AIJobProvider.BEDROCK_NOVA_REEL
            elif model_provider.lower() == "stable_video":
                request_body = self._create_stable_video_request(
                    text_prompt=text_prompt,
                    image_data=image_data,
                    image_url=image_s3_url
                )
                model_id = "stability.stable-video-diffusion-xl:1"
                provider = AIJobProvider.BEDROCK_STABLE_VIDEO
            else:
                raise ValueError(f"Unsupported model provider: {model_provider}")
            
            ai_job.provider = provider
            ai_job.progress_percentage = 40
            await db.commit()
            
            # 3. Bedrock 모델 호출
            logger.info(f"Invoking Bedrock model: {model_id}")
            ai_job.progress_percentage = 50
            await db.commit()
            
            response = self.bedrock_runtime.invoke_model(
                modelId=model_id,
                body=json.dumps(request_body),
                contentType="application/json",
            )
            
            # 4. 응답 처리
            response_body = json.loads(response["body"].read())
            ai_job.progress_percentage = 70
            await db.commit()
            
            # 5. 생성된 비디오를 S3에 업로드
            logger.info("Uploading generated video to S3")
            video_s3_url = await self._upload_video_to_s3(
                response_body=response_body,
                ai_job_id=ai_job_id,
                user_id=user_id
            )
            
            # 6. AI Job 업데이트
            ai_job.status = AIJobStatus.COMPLETED
            ai_job.output_video_url = video_s3_url
            ai_job.completed_at = datetime.utcnow()
            ai_job.progress_percentage = 100
            ai_job.output_metadata = {
                "model_id": model_id,
                "video_duration": response_body.get("duration", None),
                "video_format": response_body.get("format", "mp4"),
            }
            
            # AWS Job ID가 있는 경우 (비동기 작업)
            if "jobId" in response_body:
                ai_job.aws_job_id = response_body["jobId"]
            
            await db.commit()
            
            logger.info(f"Video generation completed: {video_s3_url}")
            
            return {
                "job_id": ai_job_id,
                "status": "completed",
                "video_url": video_s3_url,
                "progress": 100,
            }
            
        except Exception as e:
            logger.error(f"Error generating video: {str(e)}", exc_info=True)
            
            # 에러 발생 시 AI Job 상태 업데이트
            result = await db.execute(
                select(AIJob).where(AIJob.id == ai_job_id)
            )
            ai_job = result.scalar_one_or_none()
            if ai_job:
                ai_job.status = AIJobStatus.FAILED
                ai_job.error_message = str(e)
                ai_job.completed_at = datetime.utcnow()
                await db.commit()
            
            raise

    async def _download_image_from_s3(self, s3_url: str) -> bytes:
        """
        S3에서 이미지 다운로드
        
        Args:
            s3_url: S3 URL (s3://bucket/key 또는 https://bucket.s3.region.amazonaws.com/key)
        
        Returns:
            이미지 바이트 데이터
        """
        # S3 URL 파싱
        if s3_url.startswith("s3://"):
            # s3://bucket/key 형식
            parsed = s3_url.replace("s3://", "").split("/", 1)
            bucket = parsed[0]
            key = parsed[1] if len(parsed) > 1 else ""
        else:
            # HTTPS URL 형식
            parsed = urlparse(s3_url)
            bucket = parsed.netloc.split(".")[0]  # bucket.s3.region.amazonaws.com
            key = parsed.path.lstrip("/")
        
        try:
            response = self.s3_client.get_object(Bucket=bucket, Key=key)
            return response["Body"].read()
        except ClientError as e:
            logger.error(f"Error downloading image from S3: {e}")
            raise ValueError(f"Failed to download image from S3: {str(e)}")

    def _create_nova_reel_request(
        self,
        text_prompt: str,
        image_data: bytes,
        image_url: str
    ) -> dict:
        """
        Amazon Nova Reel 요청 바디 생성
        
        Nova Reel은 텍스트 프롬프트와 이미지를 모두 받을 수 있습니다.
        실제 API 스펙에 맞게 조정이 필요할 수 있습니다.
        """
        # 이미지를 base64로 인코딩
        image_base64 = base64.b64encode(image_data).decode("utf-8")
        
        # MIME 타입 추론 (간단한 추론, 실제로는 파일 확장자 또는 메타데이터 확인)
        mime_type = "image/jpeg"  # 기본값
        if image_url.lower().endswith(".png"):
            mime_type = "image/png"
        elif image_url.lower().endswith(".webp"):
            mime_type = "image/webp"
        
        return {
            "text_prompt": text_prompt,
            "image": {
                "format": mime_type,
                "source": {
                    "bytes": image_base64
                }
            },
            "duration_seconds": 5,  # 숏폼 영상 길이 (초)
            "fps": 24,  # 프레임 레이트
            "aspect_ratio": "9:16",  # 숏폼 영상 비율 (세로형)
            "video_format": "mp4",
        }

    def _create_stable_video_request(
        self,
        text_prompt: str,
        image_data: bytes,
        image_url: str
    ) -> dict:
        """
        Stable Video Diffusion 요청 바디 생성
        
        Stable Video Diffusion은 주로 이미지를 입력으로 받지만,
        텍스트 프롬프트를 사용하여 스타일을 지정할 수 있습니다.
        """
        # 이미지를 base64로 인코딩
        image_base64 = base64.b64encode(image_data).decode("utf-8")
        
        # MIME 타입 추론
        mime_type = "image/jpeg"
        if image_url.lower().endswith(".png"):
            mime_type = "image/png"
        elif image_url.lower().endswith(".webp"):
            mime_type = "image/webp"
        
        return {
            "image": image_base64,
            "text_prompt": text_prompt,  # 선택적, 스타일 지정용
            "duration": 5,  # 비디오 길이 (초)
            "fps": 8,  # 프레임 레이트 (Stable Video는 보통 낮은 FPS)
            "motion_bucket_id": 127,  # 모션 강도 (1-255)
            "cond_aug": 0.02,  # 조건 증강 값
        }

    async def _upload_video_to_s3(
        self,
        response_body: dict,
        ai_job_id: int,
        user_id: Optional[int] = None
    ) -> str:
        """
        생성된 비디오를 S3에 업로드
        
        Args:
            response_body: Bedrock 응답 바디
            ai_job_id: AI 작업 ID
            user_id: 사용자 ID (선택사항)
        
        Returns:
            업로드된 비디오의 S3 URL
        """
        # 응답에서 비디오 데이터 추출
        # 실제 응답 구조는 모델에 따라 다를 수 있습니다
        video_data = None
        
        # Nova Reel 응답 형식 (예상)
        if "video" in response_body:
            if isinstance(response_body["video"], str):
                # base64 인코딩된 비디오
                video_data = base64.b64decode(response_body["video"])
            elif "bytes" in response_body["video"]:
                video_data = base64.b64decode(response_body["video"]["bytes"])
        
        # Stable Video Diffusion 응답 형식 (예상)
        elif "video_base64" in response_body:
            video_data = base64.b64decode(response_body["video_base64"])
        elif "artifact" in response_body and "base64" in response_body["artifact"]:
            video_data = base64.b64decode(response_body["artifact"]["base64"])
        
        if not video_data:
            # 비동기 작업인 경우 (jobId 반환)
            if "jobId" in response_body:
                raise NotImplementedError(
                    "Asynchronous job processing not yet implemented. "
                    "Use polling API to check job status."
                )
            raise ValueError("No video data found in response")
        
        # S3 키 생성
        timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
        user_prefix = f"user_{user_id}/" if user_id else ""
        s3_key = f"ai-videos/{user_prefix}job_{ai_job_id}_{timestamp}.mp4"
        
        # S3에 업로드
        try:
            self.s3_client.put_object(
                Bucket=self.s3_bucket,
                Key=s3_key,
                Body=video_data,
                ContentType="video/mp4",
                Metadata={
                    "ai_job_id": str(ai_job_id),
                    "user_id": str(user_id) if user_id else "",
                }
            )
            
            # S3 URL 생성
            video_url = f"s3://{self.s3_bucket}/{s3_key}"
            # 또는 HTTPS URL
            # video_url = f"https://{self.s3_bucket}.s3.{self.bedrock_region}.amazonaws.com/{s3_key}"
            
            logger.info(f"Video uploaded to S3: {video_url}")
            return video_url
            
        except ClientError as e:
            logger.error(f"Error uploading video to S3: {e}")
            raise ValueError(f"Failed to upload video to S3: {str(e)}")

    async def check_job_status(
        self,
        db: AsyncSession,
        ai_job_id: int,
        aws_job_id: Optional[str] = None
    ) -> dict:
        """
        비동기 작업 상태 확인 (Nova Reel 등 비동기 작업 지원 시)
        
        Args:
            db: 데이터베이스 세션
            ai_job_id: AI 작업 ID
            aws_job_id: AWS 작업 ID (선택사항)
        
        Returns:
            작업 상태 정보
        """
        # AI Job 조회
        result = await db.execute(
            select(AIJob).where(AIJob.id == ai_job_id)
        )
        ai_job = result.scalar_one_or_none()
        
        if not ai_job:
            raise ValueError(f"AI Job {ai_job_id} not found")
        
        # AWS Job ID가 있는 경우 Bedrock에서 상태 확인
        if aws_job_id or ai_job.aws_job_id:
            job_id = aws_job_id or ai_job.aws_job_id
            
            try:
                # Bedrock 비동기 작업 상태 확인 (실제 API에 맞게 조정 필요)
                # response = self.bedrock_runtime.describe_model_invocation_job(jobId=job_id)
                # 현재는 구현되지 않았지만, 향후 확장 가능
                pass
            except Exception as e:
                logger.error(f"Error checking AWS job status: {e}")
        
        return {
            "job_id": ai_job_id,
            "status": ai_job.status.value,
            "progress": ai_job.progress_percentage,
            "video_url": ai_job.output_video_url,
            "error_message": ai_job.error_message,
        }


# 싱글톤 인스턴스
_ai_video_service: Optional[AIVideoService] = None


def get_ai_video_service() -> AIVideoService:
    """AIVideoService 싱글톤 인스턴스 반환"""
    global _ai_video_service
    if _ai_video_service is None:
        _ai_video_service = AIVideoService()
    return _ai_video_service
