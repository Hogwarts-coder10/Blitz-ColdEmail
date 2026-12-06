import asyncio
from contextlib import asynccontextmanager
from typing import List, Optional

from fastapi import FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from . import engine
from .models import (
    DraftOut,
    FounderSummaryOut,
    OutreachStatusPatch,
    ParseTextRequest,
    SendOutreachRequest,
    UserProfileIn,
    UserProfileOut,
)


class AuthRegisterIn(BaseModel):
    name: str
    email: str
    password: str


class AuthLoginIn(BaseModel):
    email: str
    password: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    engine.ensure_db_ready()
    yield


app = FastAPI(title="Blitz Startup Cold-Outreach Engine", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError):
    return JSONResponse(
        status_code=400,
        content={"error": {"code": "VALIDATION_ERROR", "message": str(exc)}},
    )


@app.exception_handler(KeyError)
async def key_error_handler(request: Request, exc: KeyError):
    return JSONResponse(
        status_code=404,
        content={"error": {"code": "NOT_FOUND", "message": str(exc).strip("'")}},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL_ERROR", "message": "Unexpected server error", "detail": str(exc)}},
    )


@app.get("/api/health")
async def health_check():
    return await asyncio.to_thread(engine.get_system_health)


@app.post("/api/auth/register")
async def auth_register(payload: AuthRegisterIn):
    return await asyncio.to_thread(engine.register_user, payload.name, payload.email, payload.password)


@app.post("/api/auth/login")
async def auth_login(payload: AuthLoginIn):
    return await asyncio.to_thread(engine.login_user, payload.email, payload.password)


@app.get("/api/auth/me")
async def auth_me(authorization: Optional[str] = Header(default=None)):
    token = (authorization or "").replace("Bearer ", "").strip()
    user = await asyncio.to_thread(engine.get_session_user, token)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return {"user": user}


@app.post("/api/auth/logout")
async def auth_logout(authorization: Optional[str] = Header(default=None)):
    token = (authorization or "").replace("Bearer ", "").strip()
    return await asyncio.to_thread(engine.logout_session, token)


@app.get("/api/profile", response_model=UserProfileOut)
async def get_profile():
    return await asyncio.to_thread(engine.get_user_profile)


@app.put("/api/profile", response_model=UserProfileOut)
async def update_profile(payload: UserProfileIn):
    return await asyncio.to_thread(engine.update_user_profile, payload.model_dump())


@app.post("/api/profile/parse-text", response_model=UserProfileOut)
async def parse_profile_text(payload: ParseTextRequest):
    return await asyncio.to_thread(engine.parse_and_save_text, payload.text, payload.name, payload.email)


@app.post("/api/profile/parse-pdf", response_model=UserProfileOut)
async def parse_profile_pdf(file: UploadFile = File(...)):
    raw_bytes = await file.read()
    return await asyncio.to_thread(engine.parse_and_save_pdf, raw_bytes)


@app.get("/api/founders", response_model=List[FounderSummaryOut])
async def list_ranked_founders():
    return await asyncio.to_thread(engine.get_ranked_founders)


@app.get("/api/founders/{founder_id}", response_model=FounderSummaryOut)
async def get_founder_detail(founder_id: str):
    item = await asyncio.to_thread(engine.get_founder_by_id, founder_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Founder '{founder_id}' not found.")
    return item


@app.post("/api/outreach/draft/{founder_id}", response_model=DraftOut)
async def create_or_refresh_draft(founder_id: str, regenerate: bool = False):
    return await asyncio.to_thread(engine.generate_or_get_draft, founder_id, regenerate)


@app.post("/api/outreach/send")
async def send_test_outreach(payload: SendOutreachRequest):
    return await asyncio.to_thread(
        engine.send_outreach_safely,
        payload.founder_id,
        payload.subject,
        payload.body,
        payload.test_recipient_email,
    )


@app.get("/api/outreach")
async def list_outreach():
    return await asyncio.to_thread(engine.list_all_outreach)


@app.patch("/api/outreach/{founder_id}")
async def patch_outreach(founder_id: str, payload: OutreachStatusPatch):
    return await asyncio.to_thread(
        engine.update_outreach_record,
        founder_id,
        payload.status,
        payload.subject,
        payload.body,
    )


@app.post("/api/outreach/{founder_id}/simulate-reply")
async def simulate_reply(founder_id: str):
    return await asyncio.to_thread(engine.simulate_founder_reply, founder_id)


@app.get("/api/outbox")
async def list_outbox_logs():
    return await asyncio.to_thread(engine.get_outbox_history)
