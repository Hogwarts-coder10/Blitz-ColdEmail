from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class UserProfileIn(BaseModel):
    name: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=160)
    raw_cv_text: str = Field(default="", max_length=25000)
    education: List[str] = Field(default_factory=list)
    past_companies: List[str] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    projects: List[str] = Field(default_factory=list)
    target_roles: List[str] = Field(default_factory=lambda: ["Founding Engineer", "Software Engineer", "AI Engineer"])


class UserProfileOut(UserProfileIn):
    updated_at: str
    extraction_mode: Optional[str] = None


class ParseTextRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=25000)
    name: Optional[str] = None
    email: Optional[str] = None


class StartupOut(BaseModel):
    id: str
    name: str
    domain: str
    sector: str
    stage: str
    city: str
    one_liner: str
    why_interesting: str
    tech_stack: List[str]
    source_note: str


class FounderSummaryOut(BaseModel):
    id: str
    full_name: str
    role: str
    bio: str
    education: str
    past_companies: List[str]
    interests: List[str]
    linkedin_url: str
    public_hook: str
    inferred_email: str
    email_patterns: List[str]
    mx_valid: bool
    mx_provider: str
    email_confidence: int
    match_score: int
    match_reasons: List[str]
    outreach_status: Optional[str] = None
    startup: StartupOut


class DraftOut(BaseModel):
    founder_id: str
    subject: str
    body: str
    match_score: int
    match_reasons: List[str]
    generation_mode: str
    status: str


class SendOutreachRequest(BaseModel):
    founder_id: str
    subject: str = Field(..., min_length=3, max_length=200)
    body: str = Field(..., min_length=10, max_length=4000)
    test_recipient_email: Optional[str] = None


class OutreachStatusPatch(BaseModel):
    status: Literal["draft", "sent", "replied", "follow_up"]
    subject: Optional[str] = None
    body: Optional[str] = None
