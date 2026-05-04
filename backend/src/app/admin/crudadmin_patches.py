from functools import wraps
from typing import Any

import crudadmin.admin_interface.model_view as crudadmin_model_view


def disable_crudadmin_model_event_logging() -> None:
    def log_admin_action_noop(_event_type: Any, model: Any = None) -> Any:
        def decorator(func: Any) -> Any:
            @wraps(func)
            async def wrapper(*args: Any, **kwargs: Any) -> Any:
                return await func(*args, **kwargs)

            return wrapper

        return decorator

    crudadmin_model_view.log_admin_action = log_admin_action_noop
