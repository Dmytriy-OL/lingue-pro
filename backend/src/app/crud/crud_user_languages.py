from fastcrud import FastCRUD

from ..models.user_language import UserLanguage
from ..schemas.language import (
    UserLanguageCreateInternal,
    UserLanguageDelete,
    UserLanguageRead,
    UserLanguageUpdate,
    UserLanguageUpdateInternal
)

CRUDUserLanguage = FastCRUD[
    UserLanguage,
    UserLanguageCreateInternal,
    UserLanguageUpdate,
    UserLanguageUpdateInternal,
    UserLanguageDelete,
    UserLanguageRead
]

crud_user_languages = CRUDUserLanguage(UserLanguage)