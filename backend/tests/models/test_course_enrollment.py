from datetime import datetime

from backend.src.app.models import CourseEnrollment, EnrollmentStatus


def test_course_enrollment_sets_expected_defaults():
    enrollment = CourseEnrollment(user_id=1, course_id=2)

    assert enrollment.user_id == 1
    assert enrollment.course_id == 2
    assert enrollment.status == EnrollmentStatus.ENROLLED
    assert enrollment.progress_percent == 0
    assert isinstance(enrollment.created_at, datetime)
    assert enrollment.updated_at is None