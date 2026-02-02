import axios from "axios";
import {
  Ticket,
  TicketCreate,
  TicketResolve,
  TicketListResponse,
  TicketStats,
} from "@/types/ticket";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

export const ticketApi = {
  // Create a new ticket
  create: async (
    data: TicketCreate
  ): Promise<{ id: number; status: string; message: string }> => {
    const response = await api.post("/tickets/", data);
    return response.data;
  },

  // Get all tickets with pagination
  list: async (
    page = 1,
    pageSize = 20,
    status?: string
  ): Promise<TicketListResponse> => {
    const params = new URLSearchParams({
      page: page.toString(),
      page_size: pageSize.toString(),
    });
    if (status) params.append("status", status);

    const response = await api.get(`/tickets/?${params}`);
    return response.data;
  },

  // Get a single ticket by ID
  get: async (id: number): Promise<Ticket> => {
    const response = await api.get(`/tickets/${id}`);
    return response.data;
  },

  // Resolve a ticket
  resolve: async (id: number, data: TicketResolve): Promise<Ticket> => {
    const response = await api.patch(`/tickets/${id}/resolve`, data);
    return response.data;
  },

  // Get ticket stats
  getStats: async (): Promise<TicketStats> => {
    const response = await api.get("/tickets/stats/summary");
    return response.data;
  },
};

export default api;
