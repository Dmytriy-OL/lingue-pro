from fastapi import APIRouter

from .health import router as health_router
from .auth import router as login_router
from .logout import router as logout_router
from .posts import router as posts_router
from .rate_limits import router as rate_limits_router
from .tasks import router as tasks_router
from .tiers import router as tiers_router
from .users import router as users_router
from .register import router as register_router
from .teacher import router as teacher_router
from .courses import router as courses_router
from .enrollments import router as enrollments_router
from .certificates import router as certificates_router

router = APIRouter(prefix="/api")
router.include_router(health_router)
router.include_router(login_router)
router.include_router(logout_router)
router.include_router(users_router)
router.include_router(posts_router)
router.include_router(tasks_router)
router.include_router(tiers_router)
router.include_router(rate_limits_router)
router.include_router(register_router)
router.include_router(teacher_router)
router.include_router(enrollments_router)
router.include_router(courses_router)
router.include_router(certificates_router)