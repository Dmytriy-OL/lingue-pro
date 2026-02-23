from pydantic import BaseModel


# -------------- messages / responses --------------
class MessageOut(BaseModel):
    message: str
