import { useMemo, useRef, useState } from "react";
import axios from "axios";
import { Bot, Send, Sparkles } from "lucide-react";

const EXAMPLE_QUESTIONS = [
  "What is the annual leave policy?",
  "How many sick leave days do I get?",
  "Can unused annual leave be carried forward?",
  "How do I apply for leave?",
  "What is the notice period for resignation?",
  "What happens during the resignation handover process?",
  "What are the WFH guidelines?",
  "How many days can I work from home?",
  "What equipment do I need for remote work?",
  "What health insurance benefits do we have?",
  "Are dependents covered under health insurance?",
  "How does the performance review work?",
  "When are performance reviews conducted?",
  "How are goals and OKRs evaluated?",
  "What tools does SWS AI use for communication?",
  "What is the IT password policy?",
  "How often should I change my password?",
  "What should I do if I suspect a security issue?",
  "What is the onboarding process for new employees?",
  "What documents are required during onboarding?",
  "What is the company code of conduct?",
  "What are the rules for workplace harassment?",
  "What are SWS AI's core values?",
  "What products or services does SWS AI build?",
];

const WELCOME_MESSAGE = {
  role: "assistant",
  content:
    "Hi! I'm the SWS AI company assistant. Ask me anything about our HR policies, leave, benefits, resignation process, WFH guidelines, or any other company policy.",
  sources: [],
};

function Chatbot({ apiUrl }) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);

  const sendMessage = async (text = input) => {
    const question = text.trim();

    if (!question || loading) {
      return;
    }

    setMessages((current) => [...current, { role: "user", content: question }]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post(`${apiUrl}/api/chat`, {
        message: question,
      });

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: response.data.answer,
          sources: response.data.sources || [],
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            error.response?.data?.message ||
            "I could not reach the SWS AI document assistant. Please check the backend and try again.",
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-blue-100 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Bot size={24} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
              AI Assistant
            </p>
            <h2 className="text-xl font-bold text-[#111827]">
              SWS AI Company Assistant
            </h2>
            <p className="mt-1 text-sm font-medium text-[#6b7280]">
              Powered by Gemini AI + 10 SWS AI company documents
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-blue-700">
          <Sparkles size={14} aria-hidden="true" />
          RAG enabled
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-h-[440px] flex-col rounded-lg border border-blue-100 bg-[#f8fbff]">
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[84%] rounded-lg px-4 py-3 shadow-sm ${
                    message.role === "user"
                      ? "bg-blue-600 text-white"
                      : "border border-blue-100 bg-white text-[#111827]"
                  }`}
                >
                  <p className="whitespace-pre-line text-sm leading-6">
                    {message.content}
                  </p>
                  {message.sources?.length > 0 && (
                    <div className="mt-3 border-t border-blue-100 pt-2">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-blue-700">
                        Sources
                      </p>
                      <p className="mt-1 text-xs text-[#6b7280]">
                        {message.sources.join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-lg border border-blue-100 bg-white px-4 py-3 text-sm font-semibold text-blue-700 shadow-sm">
                  SWS AI assistant is reading company documents...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-blue-100 bg-white p-4">
            <div className="flex gap-3">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about policies, leave, benefits..."
                className="min-w-0 flex-1 rounded-lg border border-blue-200 px-4 py-3 text-sm outline-none transition placeholder:text-[#6b7280] focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={!canSend}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                aria-label="Send message"
              >
                <Send size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-xs font-medium text-[#6b7280]">
              Answers sourced from SWS AI company documents only · Press Enter to send
            </p>
          </div>
        </div>

        <aside className="rounded-lg border border-blue-100 bg-white p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Example Questions
          </p>
          <div className="space-y-2">
            {EXAMPLE_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => sendMessage(question)}
                disabled={loading}
                className="w-full rounded-lg border border-blue-100 bg-[#f8fbff] px-3 py-2.5 text-left text-sm font-semibold text-[#111827] transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {question}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default Chatbot;
