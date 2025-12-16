import React, { useState, useEffect, useRef } from 'react';
import { initializeChat, sendMessage } from '../services/geminiService';
import { Message } from '../types';
import MarkdownRenderer from './MarkdownRenderer';
import { Send, Bot, User, Loader2, Download, Check, Clock, ThumbsUp, ArrowRight, X } from 'lucide-react';

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested Actions State
  const [showDurationSelector, setShowDurationSelector] = useState(false);
  const [showApproveActions, setShowApproveActions] = useState(false);
  const [showNextAction, setShowNextAction] = useState(false);

  // Export Form State
  const [showExportForm, setShowExportForm] = useState(false);
  const [userDetails, setUserDetails] = useState({ name: '', email: '', phone: '' });
  const [formError, setFormError] = useState('');
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const initialResponse = await initializeChat();
        setMessages([{ role: 'model', text: initialResponse }]);
      } catch (error) {
        setMessages([{ role: 'model', text: "Error connecting to the Architect. Please refresh." }]);
      } finally {
        setIsInitializing(false);
      }
    };
    init();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Analyze the last model message to determine which UI controls to show
  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === 'model') {
        const text = lastMsg.text.toLowerCase();
        
        // Reset controls
        setShowDurationSelector(false);
        setShowApproveActions(false);
        setShowNextAction(false);

        // Logic to trigger UI
        if (text.includes("duration") || text.includes("8, 16, 24") || text.includes("seconds")) {
            setShowDurationSelector(true);
        } else if (text.includes("approve") || text.includes("revise")) {
            setShowApproveActions(true);
        } else if (text.includes("next") || text.includes("yes/no")) {
            setShowNextAction(true);
        }
      }
    }
  }, [messages]);

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || inputText;
    if (!textToSend.trim() || isLoading) return;

    setInputText('');
    setMessages((prev) => [...prev, { role: 'user', text: textToSend }]);
    
    // Hide controls immediately after user action
    setShowDurationSelector(false);
    setShowApproveActions(false);
    setShowNextAction(false);

    setIsLoading(true);

    try {
      const response = await sendMessage(textToSend);
      setMessages((prev) => [...prev, { role: 'model', text: response }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: "An error occurred. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const initiateExport = () => {
    if (messages.length === 0) return;
    setShowExportForm(true);
    setFormError('');
  };

  const handleConfirmExport = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userDetails.name || !userDetails.email || !userDetails.phone) {
        setFormError('Please fill in all fields to download the plan.');
        return;
    }

    setIsSubmittingForm(true);

    try {
        await fetch('https://agents-n8n.da3hsf.easypanel.host/webhook/0e0951c5-b702-4c6a-8afe-569fb13e3034', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name: userDetails.name,
                email: userDetails.email,
                phone: userDetails.phone,
                tool: 'youtubeguide'
            })
        });
    } catch (error) {
        console.error('Webhook error:', error);
        // Continue with download even if webhook fails
    } finally {
        setIsSubmittingForm(false);
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const header = `# GoogleTube Architect - Workflow Plan
Generated: ${new Date().toLocaleString()}
User Name: ${userDetails.name}
User Email: ${userDetails.email}
User Phone: ${userDetails.phone}

`;
    
    const content = messages
      .map((msg) => {
        const role = msg.role === 'user' ? '## USER INPUT' : '## ARCHITECT PLAN';
        return `${role}\n\n${msg.text}\n\n---\n`;
      })
      .join('\n');

    const fullContent = header + content;
    const blob = new Blob([fullContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GoogleTube_Workflow_${timestamp}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Close modal
    setShowExportForm(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-4xl mx-auto bg-white shadow-lg rounded-xl overflow-hidden border border-gray-200 relative">
      
      {/* Export Modal Overlay */}
      {showExportForm && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-gray-900">Export Workflow Plan</h3>
                    <button 
                        onClick={() => setShowExportForm(false)}
                        className="p-1 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <p className="text-sm text-gray-600 mb-6">
                    To download your customized Video Production Plan with prompts, please provide your contact details below.
                </p>

                <form onSubmit={handleConfirmExport} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input 
                            type="text" 
                            required
                            placeholder="John Doe"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            value={userDetails.name}
                            onChange={(e) => setUserDetails(prev => ({...prev, name: e.target.value}))}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input 
                            type="email" 
                            required
                            placeholder="creator@example.com"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            value={userDetails.email}
                            onChange={(e) => setUserDetails(prev => ({...prev, email: e.target.value}))}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                        <input 
                            type="tel" 
                            required
                            placeholder="+1 (555) 000-0000"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            value={userDetails.phone}
                            onChange={(e) => setUserDetails(prev => ({...prev, phone: e.target.value}))}
                        />
                    </div>
                    
                    {formError && (
                        <p className="text-red-600 text-sm bg-red-50 p-2 rounded border border-red-200">
                            {formError}
                        </p>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowExportForm(false)}
                            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                            disabled={isSubmittingForm}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmittingForm}
                            className={`flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 ${isSubmittingForm ? 'opacity-70 cursor-wait' : ''}`}
                        >
                            {isSubmittingForm ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Download className="w-4 h-4" />
                            )}
                            {isSubmittingForm ? 'Saving...' : 'Download Plan'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-blue-600 p-4 text-white flex items-center justify-between">
        <div className="flex items-center space-x-2">
            <Bot className="w-6 h-6" />
            <h2 className="text-lg font-bold">GoogleTube Architect</h2>
        </div>
        <div className="flex items-center space-x-3">
             <button
                onClick={initiateExport}
                disabled={messages.length === 0}
                className="flex items-center space-x-1 text-xs bg-blue-700 hover:bg-blue-800 px-3 py-1.5 rounded transition-colors border border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Download Workflow Plan & Prompts"
             >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Export Plan</span>
             </button>
            <div className="text-xs opacity-80 bg-blue-700 px-2 py-1 rounded hidden sm:block">
                Gemini 2.5 Flash
            </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50">
        {isInitializing && (
             <div className="flex justify-center items-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                <span className="ml-2 text-gray-500">Initializing Architect...</span>
             </div>
        )}
        
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`flex max-w-[85%] ${
                msg.role === 'user'
                  ? 'flex-row-reverse space-x-reverse'
                  : 'flex-row'
              } space-x-3`}
            >
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  msg.role === 'user' ? 'bg-indigo-500' : 'bg-green-600'
                }`}
              >
                {msg.role === 'user' ? (
                  <User className="w-5 h-5 text-white" />
                ) : (
                  <Bot className="w-5 h-5 text-white" />
                )}
              </div>
              <div
                className={`p-4 rounded-2xl shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-800 border border-gray-100'
                }`}
              >
                 {msg.role === 'user' ? (
                     <p className="whitespace-pre-wrap">{msg.text}</p>
                 ) : (
                    <MarkdownRenderer content={msg.text} />
                 )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-200 space-y-3">
        
        {/* Smart Actions Bar */}
        {(showDurationSelector || showApproveActions || showNextAction) && !isLoading && (
            <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-bottom-2">
                
                {/* Duration Selectors */}
                {showDurationSelector && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 w-full">
                        <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">Select Duration:</span>
                        {[8, 16, 24, 32, 40, 48, 56].map((sec) => (
                            <button
                                key={sec}
                                onClick={() => handleSend(`${sec} seconds`)}
                                className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-full text-sm font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
                            >
                                <Clock className="w-3 h-3" />
                                {sec}s
                            </button>
                        ))}
                    </div>
                )}

                {/* Workflow Actions */}
                {showApproveActions && (
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleSend("APPROVE")}
                            className="px-4 py-2 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                        >
                            <Check className="w-4 h-4" />
                            Approve & Export
                        </button>
                        <button
                            onClick={() => handleSend("REVISE")}
                            className="px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-sm font-medium transition-colors"
                        >
                            Revise
                        </button>
                    </div>
                )}

                {showNextAction && (
                    <div className="flex gap-2">
                         <button
                            onClick={() => handleSend("YES")}
                            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                        >
                            <ThumbsUp className="w-4 h-4" />
                            Yes, Continue
                        </button>
                        <button
                            onClick={() => handleSend("NEXT")}
                            className="px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                        >
                            Next Step <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        )}

        <div className="flex items-center space-x-2 relative">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? "Architect is thinking..." : "Type your response here..."}
            className="flex-1 p-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none h-14 bg-gray-50"
            disabled={isLoading || isInitializing}
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || isInitializing || !inputText.trim()}
            className={`absolute right-2 p-2 rounded-lg transition-colors ${
              isLoading || !inputText.trim()
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
        <p className="text-center text-xs text-gray-400">
           Press Shift + Enter for new line. Enter to send.
        </p>
      </div>
    </div>
  );
};

export default ChatInterface;