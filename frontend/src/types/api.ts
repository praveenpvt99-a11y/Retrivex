export interface ApiWelcomeResponse {
  message: string;
}

export interface HealthResponse {
  status: string;
}

export interface MeResponse {
  user_id: string;
  email: string;
}

export interface SourceCitation {
  citation: number;
  file: string;
  page: number;
  /** UUID of the indexed document. Optional for legacy saved messages. */
  document_id?: string;
  /** Identifier of the cited chunk. Optional for legacy saved messages. */
  chunk_id?: string;
  /** Retrieved supporting text excerpt. Optional for legacy saved messages. */
  excerpt?: string;
}

export interface AskRequest {
  question: string;
}

export interface AskResponse {
  question: string;
  answer: string;
  sources: SourceCitation[];
}

export interface IndexedDocument {
  document_id: string;
  filename: string;
  pages: number;
  chunks: number;
}

export interface DocumentsResponse {
  total_documents: number;
  documents: IndexedDocument[];
}

export interface UploadSuccessResponse {
  status: "success";
  document_id: string;
  filename: string;
  pages_indexed: number;
  chunks_indexed: number;
}

export interface UploadDuplicateResponse {
  status: "duplicate";
  document_id: string;
  message: string;
}

export type UploadResponse = UploadSuccessResponse | UploadDuplicateResponse;

export interface DeleteDocumentResponse {
  status: "success";
  document_id: string;
  deleted_chunks: number;
}

export interface FastAPIValidationError {
  loc?: Array<string | number>;
  msg?: string;
  type?: string;
}

export interface FastAPIErrorBody {
  detail?: string | FastAPIValidationError[];
}
