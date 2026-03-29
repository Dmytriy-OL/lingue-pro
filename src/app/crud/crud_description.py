from fastcrud import FastCRUD

from ..models.description import Description
from ..schemas.description import DescriptionCreateInternal, DescriptionRead, DescriptionUpdate, \
    DescriptionUpdateInternal, DescriptionDelete

CRUDDescription = FastCRUD[
    Description, DescriptionCreateInternal, DescriptionRead, DescriptionUpdate,
    DescriptionUpdateInternal, DescriptionDelete]

crud_descriptions = CRUDDescription(Description)
