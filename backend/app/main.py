from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from . import config, db
from .api import activities, contacts, dashboard, deals, meta, organizations
from .errors import ApiError

# What to tell the person when a field is missing or the wrong kind of value.
FIELD_MESSAGES = {
    "name": "Enter a name",
    "organization_id": "Choose an organization",
    "contact_id": "Choose an existing contact",
    "deal_id": "Choose an existing deal",
    "stage": "Choose a stage",
    "status": "Choose a status",
    "type": "Choose a type",
    "description": "Enter a description",
    "happened_at": "Enter when it happened",
    "follow_up_date": "Enter a valid date",
    "close_date": "Enter a valid date",
    "value": "Enter a whole number of dollars, from 0 to 1,000,000,000,000",
    "probability": "Enter a number from 0 to 100",
    "index": "Enter a position of 0 or more",
}


def _validation_response(_request: Request, exc: RequestValidationError) -> JSONResponse:
    error = exc.errors()[0]
    field = str(error["loc"][-1]) if len(error["loc"]) > 1 else ""
    if error["type"] == "value_error":
        message = str(error["ctx"]["error"])
    else:
        message = FIELD_MESSAGES.get(field, error["msg"])
    return JSONResponse(status_code=422, content={"field": field, "message": message})


def _api_error_response(_request: Request, exc: ApiError) -> JSONResponse:
    content = {"message": exc.message}
    if exc.field:
        content["field"] = exc.field
    return JSONResponse(status_code=exc.status, content=content)


def create_app(db_path: str | None = None, seed_new: bool = True) -> FastAPI:
    """Builds the app on a database file, creating it (and filling it with sample data) when it's new."""
    path = db_path or config.db_path()
    is_new = not Path(path).exists()
    Path(path).parent.mkdir(parents=True, exist_ok=True)

    app = FastAPI(title="Accountable")
    app.state.engine = db.make_engine(path)
    db.create_schema(app.state.engine)
    if is_new and seed_new:
        from .seed import seed

        seed(app.state.engine)

    app.add_exception_handler(RequestValidationError, _validation_response)
    app.add_exception_handler(ApiError, _api_error_response)
    for module in (meta, organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")
    if config.test_mode():
        from .api import testing

        app.include_router(testing.router, prefix="/api")
    return app

