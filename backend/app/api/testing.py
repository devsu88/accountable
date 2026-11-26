"""Only mounted when ACCOUNTABLE_TEST_MODE=1, so the normal app never has it."""

from fastapi import APIRouter, Request

from .. import seed

router = APIRouter(prefix="/test")


@router.post("/reset")
def reset(request: Request):
    seed.reset_and_seed(request.app.state.engine)
    return {"ok": True}
