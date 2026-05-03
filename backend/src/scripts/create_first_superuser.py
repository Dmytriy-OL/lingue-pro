import asyncio
import logging
from datetime import UTC, datetime

from sqlalchemy import select

from ..app.core.config import settings
from ..app.core.db.database import AsyncSession, local_session
from ..app.core.security import get_password_hash
from ..app.models.user import User

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def create_first_user(session: AsyncSession) -> None:
    try:
        name = settings.ADMIN_NAME
        email = settings.ADMIN_EMAIL
        hashed_password = get_password_hash(settings.ADMIN_PASSWORD)

        query = select(User).filter_by(email=email)
        result = await session.execute(query)
        user = result.scalar_one_or_none()

        if user is None:
            admin_user = User(
                name=name,
                surname=None,
                email=email,
                hashed_password=hashed_password,
                verification_token=None,
                token_expires_at=None,
                is_email_verified=True,
                registration_completed_at=datetime.now(UTC),
                profile_image_url="https://profileimageurl.com",
                is_deleted=False,
                deleted_at=None,
                is_superuser=True,
                tier_id=None,
                created_at=datetime.now(UTC),
                updated_at=None,
            )
            session.add(admin_user)
            await session.commit()
            logger.info(f"Admin user {email} created successfully.")

        else:
            user.hashed_password = hashed_password
            user.is_superuser = True
            user.is_deleted = False
            if user.registration_completed_at is None:
                user.registration_completed_at = datetime.now(UTC)
            await session.commit()
            logger.info(f"Admin user {email} already exists. Updated superuser access and password.")

    except Exception as e:
        logger.error(f"Error creating admin user: {e}")
        await session.rollback()


async def main():
    async with local_session() as session:
        await create_first_user(session)


if __name__ == "__main__":
    loop = asyncio.get_event_loop()
    loop.run_until_complete(main())
