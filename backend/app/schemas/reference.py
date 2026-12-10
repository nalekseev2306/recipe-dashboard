from pydantic import BaseModel, ConfigDict, Field


class ReferenceCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)


class ReferenceUpdate(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)


class ReferenceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
