import boto3
from ..config import settings

s3 = boto3.client(
    "s3",
    endpoint_url=settings.R2_ENDPOINT,
    aws_access_key_id=settings.R2_ACCESS_KEY_ID,
    aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
)


async def upload_image_to_r2(file, user_uuid: str) -> str:
    file_key = f"avatars/{user_uuid}.jpg"
    s3.upload_fileobj(file.file, "lingue-pro", file_key)
    return f"{settings.R2_PUBLIC_URL}/{file_key}"


async def delete_image_from_r2(user_uuid: str):
    file_key = f"avatars/{user_uuid}.jpg"
    s3.delete_object(Bucket=settings.BUCKET_NAME, Key=file_key)
