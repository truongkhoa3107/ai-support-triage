export type TicketStatus = "pending" | "processing" | "processed" | "resolved";
export type TicketCategory =
  | "Billing"
  | "Technical"
  | "Feature Request"
  | "Unknown";
export type TicketUrgency = "High" | "Medium" | "Low";

export interface Ticket {
  id: number;
  customer_name: string;
  customer_email: string;
  subject: string;
  complaint: string;
  status: TicketStatus;
  category: TicketCategory | null;
  urgency: TicketUrgency | null;
  sentiment_score: number | null;
  ai_draft_response: string | null;
  final_response: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string | null;
  processed_at: string | null;
  resolved_at: string | null;
}

export interface TicketCreate {
  customer_name: string;
  customer_email: string;
  subject: string;
  complaint: string;
}

export interface TicketResolve {
  final_response: string;
  resolved_by: string;
}

export interface TicketListResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  page_size: number;
}

export interface TicketStats {
  total: number;
  by_status: {
    pending: number;
    processing: number;
    processed: number;
    resolved: number;
  };
  by_urgency: {
    high: number;
    medium: number;
    low: number;
  };
}
