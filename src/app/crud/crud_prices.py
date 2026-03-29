from fastcrud import FastCRUD

from ..models.price import Price
from ..schemas.price import PriceCreateInternal, PriceRead, PriceUpdate, \
    PriceUpdateInternal, PriceDelete

CRUDPrice = FastCRUD[
    Price, PriceCreateInternal, PriceRead, PriceUpdate,
    PriceUpdateInternal, PriceDelete]

crud_prices = CRUDPrice(Price)
