"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ticketApi } from "@/lib/api";
import { TicketCreate } from "@/types/ticket";
import { Send, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

export default function SubmitTicketPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<TicketCreate>({
    customer_name: "",
    customer_email: "",
    subject: "",
    complaint: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await ticketApi.create(formData);
      setSuccess(result.id);

      // Clear form
      setFormData({
        customer_name: "",
        customer_email: "",
        subject: "",
        complaint: "",
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to submit ticket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Submit a Support Ticket
        </h1>
        <p className="text-gray-500">
          Describe your issue and our AI will analyze it immediately.
        </p>
      </div>

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <CheckCircle className="w-6 h-6 text-green-600 mr-3" />
            <div>
              <h3 className="font-semibold text-green-900">
                Ticket Submitted Successfully!
              </h3>
              <p className="text-green-700 text-sm">
                Your ticket #{success} has been created. AI analysis is in
                progress.
              </p>
            </div>
          </div>
          <div className="mt-4 flex space-x-3">
            <button
              onClick={() => router.push(`/ticket/${success}`)}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
            >
              View Ticket
            </button>
            <button
              onClick={() => setSuccess(null)}
              className="px-4 py-2 bg-white text-green-700 border border-green-300 rounded-md hover:bg-green-50 text-sm"
            >
              Submit Another
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="w-6 h-6 text-red-600 mr-3" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Form */}
      {!success && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-sm p-6"
        >
          {/* Customer Name */}
          <div className="mb-4">
            <label
              htmlFor="customer_name"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Your Name *
            </label>
            <input
              type="text"
              id="customer_name"
              name="customer_name"
              value={formData.customer_name}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="John Doe"
            />
          </div>

          {/* Customer Email */}
          <div className="mb-4">
            <label
              htmlFor="customer_email"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Email Address *
            </label>
            <input
              type="email"
              id="customer_email"
              name="customer_email"
              value={formData.customer_email}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="john@example.com"
            />
          </div>

          {/* Subject */}
          <div className="mb-4">
            <label
              htmlFor="subject"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Subject *
            </label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Brief description of your issue"
            />
          </div>

          {/* Complaint */}
          <div className="mb-6">
            <label
              htmlFor="complaint"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Describe Your Issue *
            </label>
            <textarea
              id="complaint"
              name="complaint"
              value={formData.complaint}
              onChange={handleChange}
              required
              rows={6}
              minLength={10}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Please describe your issue in detail. Include any relevant information such as error messages, steps to reproduce, or account details."
            />
            <p className="text-xs text-gray-500 mt-1">Minimum 10 characters</p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" />
                Submit Ticket
              </>
            )}
          </button>

          <p className="text-xs text-gray-500 text-center mt-4">
            Your ticket will be analyzed by AI and prioritized automatically. A
            support agent will review it shortly.
          </p>
        </form>
      )}

      {/* Sample Tickets for Testing */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-semibold text-gray-700 mb-3">
          Quick Test Examples
        </h3>
        <p className="text-sm text-gray-500 mb-3">
          Click to auto-fill the form:
        </p>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() =>
              setFormData({
                customer_name: "Sarah Johnson",
                customer_email: "sarah@example.com",
                subject: "Charged twice for my subscription",
                complaint:
                  "I was charged $29.99 twice this month for my premium subscription. I checked my bank statement and there are two identical charges on Jan 15th and Jan 18th. This is completely unacceptable and I want an immediate refund. I've been a loyal customer for 2 years and this is very frustrating!",
              })
            }
            className="block w-full text-left px-3 py-2 text-sm bg-white border rounded hover:bg-gray-50"
          >
            🔴 <strong>High Urgency - Billing</strong>: Double charge complaint
          </button>
          <button
            type="button"
            onClick={() =>
              setFormData({
                customer_name: "Mike Chen",
                customer_email: "mike@techcorp.com",
                subject: "API returning 500 errors intermittently",
                complaint:
                  'Our integration with your API has been experiencing intermittent 500 errors since yesterday. It happens about 20% of the time. Here\'s a sample error: "Internal Server Error: Database connection timeout". This is affecting our production environment. Can you please investigate?',
              })
            }
            className="block w-full text-left px-3 py-2 text-sm bg-white border rounded hover:bg-gray-50"
          >
            🟡 <strong>Medium Urgency - Technical</strong>: API errors
          </button>
          <button
            type="button"
            onClick={() =>
              setFormData({
                customer_name: "Emily Davis",
                customer_email: "emily@startup.io",
                subject: "Feature suggestion: Dark mode",
                complaint:
                  "Love your product! I was wondering if you could add a dark mode option to the dashboard. Working late nights and the bright white background can be a bit harsh on the eyes. Would really appreciate this feature. Keep up the great work!",
              })
            }
            className="block w-full text-left px-3 py-2 text-sm bg-white border rounded hover:bg-gray-50"
          >
            🟢 <strong>Low Urgency - Feature Request</strong>: Dark mode
            suggestion
          </button>
        </div>
      </div>
    </div>
  );
}
