import boto3
import uuid
from datetime import datetime, UTC
from pathlib import Path
from ..config import settings
from fastapi import UploadFile

s3 = boto3.client(
    "s3",
    endpoint_url=settings.R2_ENDPOINT,
    aws_access_key_id=settings.R2_ACCESS_KEY_ID,
    aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
)


def _normalize_extension(filename: str | None, fallback: str = ".bin") -> str:
    if not filename:
        return fallback
    ext = Path(filename).suffix.lower()
    return ext if ext else fallback


def _build_object_key(*parts: str) -> str:
    cleaned_parts = [part.strip("/").replace("\\", "/") for part in parts if part and part.strip("/")]
    return "/".join(cleaned_parts)


def _public_url(file_key: str) -> str:
    return f"{settings.R2_PUBLIC_URL.rstrip('/')}/{file_key}"


async def upload_image_to_r2(file: UploadFile, user_id: str) -> str:
    # Keep avatars deterministic so each new upload replaces previous one.
    file_key = _build_object_key("users", user_id, "avatar.jpg")
    s3.upload_fileobj(file.file, settings.BUCKET_NAME, file_key, ExtraArgs={"ContentType": file.content_type})
    return _public_url(file_key)


async def delete_image_from_r2(user_id: str):
    file_key = _build_object_key("users", user_id, "avatar.jpg")
    s3.delete_object(Bucket=settings.BUCKET_NAME, Key=file_key)


async def upload_file_to_r2(file: UploadFile, user_id: str, folder: str) -> str:
    extension = _normalize_extension(file.filename)
    unique_id = uuid.uuid4()
    created_at = datetime.now(UTC)
    file_key = _build_object_key(
        folder,
        user_id,
        str(created_at.year),
        f"{created_at.month:02d}",
        f"{created_at.day:02d}",
        f"{unique_id}{extension}",
    )

    s3.upload_fileobj(
        file.file,
        settings.BUCKET_NAME,
        file_key,
        ExtraArgs={"ContentType": file.content_type}
    )
    return _public_url(file_key)
