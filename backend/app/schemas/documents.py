from datetime import datetime
from pydantic import BaseModel, ConfigDict


class DocumentResponse(BaseModel):
    id: int
    document_type: str
    original_filename: str
    media_type: str
    extension: str
    size_bytes: int
    page_count: int | None
    processing_status: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class DocumentDetail(DocumentResponse):
    extracted_text_preview: str
    extracted_character_count: int
