from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class UserCertificateRead(BaseModel):
    certificate_code: str
    awarded_at: datetime
    course_id: int
    course_title: str
    course_level: str
    user_name: str
    course_certificate_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
