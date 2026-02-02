"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ticketApi } from "@/lib/api";
import { Ticket } from "@/types/ticket";
import { formatDistanceToNow, format } from "date-fns";
import {
  ArrowLeft,
  User,
  Mail,
  Clock,
  CheckCircle,
  Loader2,
  AlertCircle,
  Send,
} from "lucide-react";

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = Number(params.id);

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state for resolution
  const [draftResponse, setDraftResponse] = useState("");
  const [agentName, setAgentName] = useState("");

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const data = await ticketApi.get(ticketId);
        setTicket(data);
        // Pre-fill with AI draft if available
        if (data.ai_draft_response) {
          setDraftResponse(data.ai_draft_response);
        }
      } catch (err) {
        setError("Failed to load ticket");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchTicket();

    // Poll for updates if ticket is still processing
    const interval = setInterval(async () => {
      if (ticket?.status === "pending" || ticket?.status === "processing") {
        const data = await ticketApi.get(ticketId);
        setTicket(data);
        if (data.ai_draft_response && !draftResponse) {
          setDraftResponse(data.ai_draft_response);
        }
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [ticketId, ticket?.status, draftResponse]);

  const handleResolve = async () => {
    if (!draftResponse.trim() || !agentName.trim()) {
      setError("Please fill in all fields");
      return;
    }

    setResolving(true);
    setError(null);

    try {
      await ticketApi.resolve(ticketId, {
        final_response: draftResponse,
        resolved_by: agentName,
      });
      router.push("/");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to resolve ticket");
    } finally {
      setResolving(false);
    }
  };

  const getUrgencyColor = () => {
    switch (ticket?.urgency) {
      case "High":
        return "text-red-600 bg-red-100";
      case "Medium":
        return "text-amber-600 bg-amber-100";
      case "Low":
        return "text-green-600 bg-green-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const getCategoryColor = () => {
    switch (ticket?.category) {
      case "Billing":
        return "text-emerald-600 bg-emerald-100";
      case "Technical":
        return "text-blue-600 bg-blue-100";
      case "Feature Request":
        return "text-violet-600 bg-violet-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Ticket not found</p>
        <button
          onClick={() => router.push("/")}
          className="mt-4 text-blue-600 hover:underline"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => router.push("/")}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </button>

      {/* Ticket Header */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              #{ticket.id} - {ticket.subject}
            </h1>
            <div className="flex items-center space-x-3">
              {ticket.category && (
                <span
                  className={`px-3 py-1 text-sm font-medium rounded-full ${getCategoryColor()}`}
                >
                  {ticket.category}
                </span>
              )}
              {ticket.urgency && (
                <span
                  className={`px-3 py-1 text-sm font-medium rounded-full ${getUrgencyColor()}`}
                >
                  {ticket.urgency} Urgency
                </span>
              )}
              <span
                className={`px-3 py-1 text-sm font-medium rounded-full ${
                  ticket.status === "resolved"
                    ? "bg-green-100 text-green-600"
                    : ticket.status === "processed"
                    ? "bg-purple-100 text-purple-600"
                    : ticket.status === "processing"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {ticket.status === "processing" && (
                  <Loader2 className="w-3 h-3 inline mr-1 animate-spin" />
                )}
                {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
              </span>
            </div>
          </div>
          {ticket.sentiment_score && (
            <div className="text-right">
              <p className="text-sm text-gray-500">Sentiment</p>
              <p
                className={`text-2xl font-bold ${
                  ticket.sentiment_score <= 3
                    ? "text-red-600"
                    : ticket.sentiment_score <= 6
                    ? "text-amber-600"
                    : "text-green-600"
                }`}
              >
                {ticket.sentiment_score}/10
              </p>
            </div>
          )}
        </div>

        {/* Customer Info */}
        <div className="flex items-center space-x-6 text-sm text-gray-600 border-t pt-4">
          <span className="flex items-center">
            <User className="w-4 h-4 mr-2" />
            {ticket.customer_name}
          </span>
          <span className="flex items-center">
            <Mail className="w-4 h-4 mr-2" />
            {ticket.customer_email}
          </span>
          <span className="flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            {format(new Date(ticket.created_at), "PPp")}
          </span>
        </div>
      </div>

      {/* Customer Complaint */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">
          Customer Complaint
        </h2>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-gray-700 whitespace-pre-wrap">
            {ticket.complaint}
          </p>
        </div>
      </div>

      {/* AI Analysis Status */}
      {(ticket.status === "pending" || ticket.status === "processing") && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
          <div className="flex items-center">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin mr-3" />
            <div>
              <h3 className="font-semibold text-blue-900">
                AI Processing in Progress
              </h3>
              <p className="text-blue-700 text-sm">
                The AI is analyzing this ticket. This usually takes 3-5
                seconds...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Resolution Section - Only show if processed */}
      {ticket.status === "processed" && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Resolve Ticket
          </h2>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-center">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* AI Draft - Editable */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Response to Customer
              <span className="text-gray-400 font-normal ml-2">
                (AI draft - feel free to edit)
              </span>
            </label>
            <textarea
              value={draftResponse}
              onChange={(e) => setDraftResponse(e.target.value)}
              rows={6}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter your response to the customer..."
            />
          </div>

          {/* Agent Name */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Name
            </label>
            <input
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Agent name"
            />
          </div>

          {/* Resolve Button */}
          <button
            onClick={handleResolve}
            disabled={resolving}
            className="w-full flex items-center justify-center px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {resolving ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Resolving...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Resolve Ticket
              </>
            )}
          </button>
        </div>
      )}

      {/* Already Resolved */}
      {ticket.status === "resolved" && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <CheckCircle className="w-6 h-6 text-green-600 mr-3" />
            <h3 className="font-semibold text-green-900">Ticket Resolved</h3>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-500">Resolved by</p>
              <p className="font-medium text-gray-900">{ticket.resolved_by}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Final Response</p>
              <p className="text-gray-700 bg-white rounded-lg p-3 mt-1">
                {ticket.final_response}
              </p>
            </div>
            {ticket.resolved_at && (
              <div>
                <p className="text-sm text-gray-500">Resolved at</p>
                <p className="text-gray-700">
                  {format(new Date(ticket.resolved_at), "PPp")}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
