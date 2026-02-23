from fastcrud import FastCRUD

from ..models.pending_user import PendingUser
from ..schemas.pending_user import PendingUserCreateInternal, PendingUserRead, PendingUserUpdate, \
    PendingUserUpdateInternal, PendingUserDelete

CRUDPendingUser = FastCRUD[
    PendingUser,
    PendingUserCreateInternal,
    PendingUserUpdate,
    PendingUserUpdateInternal,
    PendingUserDelete,
    PendingUserRead
]

crud_pending_user = CRUDPendingUser(PendingUser)
