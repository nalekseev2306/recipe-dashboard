from pydantic import BaseModel, ConfigDict, Field


class ReferenceCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)


class ReferenceUpdate(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)


class ReferenceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class CountryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)
    continents_id: int


class CountryUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=45)
    continents_id: int | None = None


class CountryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    continent: ReferenceRead
