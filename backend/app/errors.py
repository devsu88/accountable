class ApiError(Exception):
    """An error the API reports to the client: 404 {message} or 422 {field, message}."""

    def __init__(self, status: int, message: str, field: str | None = None):
        self.status = status
        self.message = message
        self.field = field


def not_found(what: str) -> ApiError:
    return ApiError(404, f"This {what} no longer exists")


def invalid(field: str, message: str) -> ApiError:
    return ApiError(422, message, field)
