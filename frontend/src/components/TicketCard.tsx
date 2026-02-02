"use client";

import { Ticket } from "@/types/ticket";
import { formatDistanceToNow } from "date-fns";
import { Clock, User, Mail, AlertCircle } from "lucide-react";

interface TicketCardProps {
  ticket: Ticket;
  onClick: () => void;
}

export default function TicketCard({ ticket, onClick }: TicketCardProps) {
  // Color coding based on urgency - KEY REQUIREMENT
  const getUrgencyStyles = () => {
    switch (ticket.urgency) {
      case "High":
        return "border-l-4 border-l-red-500 bg-red-50";
      case "Medium":
        return "border-l-4 border-l-amber-500 bg-amber-50";
      case "Low":
        return "border-l-4 border-l-green-500 bg-green-50";
      default:
        return "border-l-4 border-l-gray-300 bg-gray-50";
    }
  };

  const getUrgencyBadge = () => {
    switch (ticket.urgency) {
      case "High":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
            High
          </span>
        );
      case "Medium":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
            Medium
          </span>
        );
      case "Low":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
            Low
          </span>
        );
      default:
        return null;
    }
  };

  const getStatusBadge = () => {
    switch (ticket.status) {
      case "pending":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-600">
            Pending
          </span>
        );
      case "processing":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 animate-pulse">
            Processing...
          </span>
        );
      case "processed":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
            Ready for Review
          </span>
        );
      case "resolved":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
            Resolved
          </span>
        );
      default:
        return null;
    }
  };

  const getCategoryBadge = () => {
    if (!ticket.category) return null;

    const colors: Record<string, string> = {
      Billing: "bg-emerald-100 text-emerald-800",
      Technical: "bg-blue-100 text-blue-800",
      "Feature Request": "bg-violet-100 text-violet-800",
      Unknown: "bg-gray-100 text-gray-600",
    };

    return (
      <span
        className={`px-2 py-1 text-xs font-semibold rounded-full ${
          colors[ticket.category] || colors["Unknown"]
        }`}
      >
        {ticket.category}
      </span>
    );
  };

  return (
    <div
      className={`rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer ${getUrgencyStyles()}`}
      onClick={onClick}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">
            #{ticket.id} - {ticket.subject}
          </h3>
          <div className="flex items-center space-x-2 ml-2 flex-shrink-0">
            {getUrgencyBadge()}
            {getStatusBadge()}
          </div>
        </div>

        {/* Category */}
        <div className="mb-3">{getCategoryBadge()}</div>

        {/* Complaint preview */}
        <p className="text-gray-600 text-sm line-clamp-2 mb-3">
          {ticket.complaint}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span className="flex items-center">
              <User className="w-3 h-3 mr-1" />
              {ticket.customer_name}
            </span>
            <span className="flex items-center">
              <Mail className="w-3 h-3 mr-1" />
              {ticket.customer_email}
            </span>
          </div>
          <span className="flex items-center">
            <Clock className="w-3 h-3 mr-1" />
            {formatDistanceToNow(new Date(ticket.created_at), {
              addSuffix: true,
            })}
          </span>
        </div>

        {/* Sentiment indicator */}
        {ticket.sentiment_score && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <div className="flex items-center text-xs text-gray-500">
              <AlertCircle className="w-3 h-3 mr-1" />
              <span>Sentiment Score: </span>
              <span
                className={`ml-1 font-semibold ${
                  ticket.sentiment_score <= 3
                    ? "text-red-600"
                    : ticket.sentiment_score <= 6
                    ? "text-amber-600"
                    : "text-green-600"
                }`}
              >
                {ticket.sentiment_score}/10
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
