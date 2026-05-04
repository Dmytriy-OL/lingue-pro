from typing import Optional

from crudadmin import CRUDAdmin
from crudadmin.admin_interface.model_view import PasswordTransformer

from ..core.config import EnvironmentOption, settings
from ..core.db.database import async_get_db
from ..core.security import get_password_hash
from .crudadmin_patches import disable_crudadmin_model_event_logging

# Імпорт моделей
from ..models.user import User
from ..models.language import Language
from ..models.user_language import UserLanguage
from ..models.tier import Tier
from ..models.post import Post
from ..models.course import Course
from ..models.course_unit import CourseUnit
from ..models.lesson import Lesson
from ..models.exercise import Exercise
from ..models.lesson_progress import LessonProgress
from ..models.exercise_attempt import ExerciseAttempt

# Імпорт схем
from ..schemas.admin import (
    PostCreateAdmin,
    CourseAdminCreate,
    CourseAdminUpdate,
    CourseUnitAdminCreate,
    CourseUnitAdminUpdate,
    LessonAdminCreate,
    LessonAdminUpdate,
    ExerciseAdminCreate,
    ExerciseAdminUpdate,
    ExerciseAttemptAdminCreate,
    ExerciseAttemptAdminUpdate,
    LessonProgressAdminCreate,
    LessonProgressAdminUpdate,
    UserAdminCreate,
    UserAdminInternal,
    UserAdminUpdate,
    UserLanguageAdminCreate,
)
from ..schemas.language import (
    LanguageCreate,
    LanguageUpdate,
    UserLanguageUpdate,
)
from ..schemas.tier import TierCreate, TierUpdate
from ..schemas.post import PostUpdate


def register_admin_views(admin: CRUDAdmin) -> None:
    """Реєстрація моделей в інтерфейсі адміністрування."""
    disable_crudadmin_model_event_logging()

    # Налаштування для автоматичного хешування паролів
    password_transformer = PasswordTransformer(
        password_field="password",
        hashed_field="hashed_password",
        hash_function=get_password_hash,
        required_fields=["email"],
    )

    # 1. Користувачі
    admin.add_view(
        model=User,
        create_schema=UserAdminCreate,
        update_schema=UserAdminUpdate,
        update_internal_schema=UserAdminInternal,
        password_transformer=password_transformer,
        allowed_actions={"view", "create", "update"},
    )

    # 2. Мови (Довідник)
    admin.add_view(
        model=Language,
        create_schema=LanguageCreate,
        update_schema=LanguageUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 3. Цілі навчання (Мови користувачів)
    admin.add_view(
        model=UserLanguage,
        create_schema=UserLanguageAdminCreate,
        update_schema=UserLanguageUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 4. Рівні доступу (Tiers)
    admin.add_view(
        model=Tier,
        create_schema=TierCreate,
        update_schema=TierUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 5. Пости
    admin.add_view(
        model=Post,
        create_schema=PostCreateAdmin,
        update_schema=PostUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 6. Курси
    admin.add_view(
        model=Course,
        create_schema=CourseAdminCreate,
        update_schema=CourseAdminUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 7. Модулі курсів
    admin.add_view(
        model=CourseUnit,
        create_schema=CourseUnitAdminCreate,
        update_schema=CourseUnitAdminUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 8. Уроки
    admin.add_view(
        model=Lesson,
        create_schema=LessonAdminCreate,
        update_schema=LessonAdminUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 9. Вправи
    admin.add_view(
        model=Exercise,
        create_schema=ExerciseAdminCreate,
        update_schema=ExerciseAdminUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 10. Прогрес уроків
    admin.add_view(
        model=LessonProgress,
        create_schema=LessonProgressAdminCreate,
        update_schema=LessonProgressAdminUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )

    # 11. Спроби вправ
    admin.add_view(
        model=ExerciseAttempt,
        create_schema=ExerciseAttemptAdminCreate,
        update_schema=ExerciseAttemptAdminUpdate,
        allowed_actions={"view", "create", "update", "delete"},
    )


def create_admin_interface() -> Optional[CRUDAdmin]:
    """Створення та конфігурація об'єкта адмінки."""
    if not settings.CRUD_ADMIN_ENABLED:
        return None

    session_backend = "memory"
    redis_config = None

    if settings.CRUD_ADMIN_REDIS_ENABLED:
        session_backend = "redis"
        redis_config = {
            "host": settings.CRUD_ADMIN_REDIS_HOST,
            "port": settings.CRUD_ADMIN_REDIS_PORT,
            "db": settings.CRUD_ADMIN_REDIS_DB,
            "password": settings.CRUD_ADMIN_REDIS_PASSWORD if settings.CRUD_ADMIN_REDIS_PASSWORD != "None" else None,
        }

    admin = CRUDAdmin(
        session=async_get_db,
        SECRET_KEY=settings.SECRET_KEY.get_secret_value(),
        mount_path=settings.CRUD_ADMIN_MOUNT_PATH,
        session_backend=session_backend,
        redis_config=redis_config,
        allowed_ips=settings.CRUD_ADMIN_ALLOWED_IPS_LIST if settings.CRUD_ADMIN_ALLOWED_IPS_LIST else None,
        allowed_networks=settings.CRUD_ADMIN_ALLOWED_NETWORKS_LIST
        if settings.CRUD_ADMIN_ALLOWED_NETWORKS_LIST
        else None,
        max_sessions_per_user=settings.CRUD_ADMIN_MAX_SESSIONS,
        session_timeout_minutes=settings.CRUD_ADMIN_SESSION_TIMEOUT,
        secure_cookies=settings.SESSION_SECURE_COOKIES,
        enforce_https=settings.ENVIRONMENT == EnvironmentOption.PRODUCTION,
        track_events=settings.CRUD_ADMIN_TRACK_EVENTS,
        track_sessions_in_db=settings.CRUD_ADMIN_TRACK_SESSIONS,
        initial_admin={
            "username": settings.ADMIN_USERNAME,
            "password": settings.ADMIN_PASSWORD,
        }
        if settings.ADMIN_USERNAME and settings.ADMIN_PASSWORD
        else None,
    )

    register_admin_views(admin)

    return admin
