
import React, { useState, useRef, useEffect } from 'react';
import { Shield, User, Database, Send, Terminal, RefreshCw, CheckCircle, CloudUpload, Phone, Tag, FileJson, Cpu, Zap, Activity, BrainCircuit, Globe, Code, MessageSquare } from 'lucide-react';
import { analyzeMessage } from './services/gemini';
import { ChatSession, Message, ApiRequest, ApiMessage, ApiResponse } from './types';

const App: React.FC = () => {
  const [session, setSession] = useState<ChatSession>({
    sessionId: 'wertyu-dfghj-ertyui',
    messages: [],
    totalIntel: { bankAccounts: [], upiIds: [], phishingLinks: [], phoneNumbers: [], suspiciousKeywords: [] },
    isScam: false,
    latestProbability: 0,
    status: 'idle',
    agentNotes: ''
  });
  const [inputValue, setInputValue] = useState('');
  const [viewMode, setViewMode] = useState<'chat' | 'json'>('chat');
  const [reasoning, setReasoning] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [session.messages]);

  const processApiEvent = async (input: string) => {
    if (!input.trim() || session.status === 'analyzing' || session.status === 'submitted') return;

    let request: ApiRequest;
    let isRawJson = false;
    
    try {
      const parsed = JSON.parse(input);
      if (parsed.message && (parsed.sessionId || parsed.message.text)) {
        request = parsed as ApiRequest;
        isRawJson = true;
      } else {
        throw new Error("Missing fields");
      }
    } catch (e) {
      // Fallback for easy testing
      request = {
        sessionId: session.sessionId,
        message: { sender: 'scammer', text: input, timestamp: Date.now() },
        conversationHistory: session.messages.map(m => ({
          sender: m.role === 'scammer' ? 'scammer' : 'user',
          text: m.text,
          timestamp: m.timestamp.getTime()
        })),
        metadata: { channel: 'Console', language: 'English', locale: 'IN' }
      };
    }

    const scammerMsg: Message = {
      id: `scam-${Date.now()}`,
      role: 'scammer',
      text: request.message.text,
      timestamp: new Date(request.message.timestamp),
      rawRequest: request
    };

    const updatedMessages = [...session.messages, scammerMsg];
    const historyText = request.conversationHistory.map(m => `${m.sender}: ${m.text}`).join('\n');

    setSession(prev => ({ 
      ...prev, 
      messages: updatedMessages,
      status: 'analyzing',
      metadata: request.metadata 
    }));
    setInputValue('');

    try {
      const result = await analyzeMessage(scammerMsg.text, historyText, request.metadata);

      // Official response format as per rules
      const apiResponse: ApiResponse = {
        status: result.scam_detected ? 'scam_detected' : 'in_progress',
        reply: result.reply,
        raw_intelligence: result.intel
      };

      setTimeout(() => {
        const agentMsg: Message = {
          id: `agent-${Date.now()}`,
          role: 'honeypot',
          text: result.reply,
          timestamp: new Date(),
          rawResponse: apiResponse
        };

        setReasoning(result.reasoning);
        setSession(prev => ({
          ...prev,
          messages: [...updatedMessages, agentMsg],
          isScam: prev.isScam || result.scam_detected,
          latestProbability: result.scam_probability,
          status: result.scam_detected ? 'handoff' : 'active',
          agentNotes: result.reasoning,
          totalIntel: {
            bankAccounts: [...new Set([...prev.totalIntel.bankAccounts, ...result.intel.bankAccounts])],
            upiIds: [...new Set([...prev.totalIntel.upiIds, ...result.intel.upiIds])],
            phishingLinks: [...new Set([...prev.totalIntel.phishingLinks, ...result.intel.phishingLinks])],
            phoneNumbers: [...new Set([...prev.totalIntel.phoneNumbers, ...result.intel.phoneNumbers])],
            suspiciousKeywords: [...new Set([...prev.totalIntel.suspiciousKeywords, ...result.intel.suspiciousKeywords])],
          }
        }));
      }, 1000);
    } catch (error) {
      console.error("API Processing Error", error);
      setSession(prev => ({ ...prev, status: 'active' }));
    }
  };

  const submitFinalResult = async () => {
    setSession(prev => ({ ...prev, status: 'submitted' }));
    try {
      await fetch("https://hackathon.guvi.in/api/updateHoneyPotFinalResult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.sessionId,
          scamDetected: session.isScam,
          totalMessagesExchanged: session.messages.length,
          extractedIntelligence: session.totalIntel,
          agentNotes: session.agentNotes
        })
      });
      alert("Final Intelligence Transmitted.");
    } catch (e) {
      alert("Transmission Failure. Data preserved.");
    }
  };

  const resetSession = () => {
    setSession({
      sessionId: `wertyu-${Math.random().toString(36).substr(2, 5)}`,
      messages: [],
      totalIntel: { bankAccounts: [], upiIds: [], phishingLinks: [], phoneNumbers: [], suspiciousKeywords: [] },
      isScam: false,
      latestProbability: 0,
      status: 'idle',
      agentNotes: ''
    });
    setReasoning(null);
  };

  return (
    <div className="flex flex-col h-screen max-h-screen bg-[#020202] text-gray-300 overflow-hidden font-sans selection:bg-red-500/20">
      {/* REST API Simulation Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-[#0a0a0a] border-b border-gray-800 shadow-2xl z-20">
        <div className="flex items-center space-x-5">
          <div className="relative">
            <div className={`p-2.5 rounded-lg bg-gray-900 border border-gray-800 ${session.isScam ? 'border-red-500/40 shadow-red-500/10 shadow-lg' : ''}`}>
              <Shield className={`w-5 h-5 ${session.isScam ? 'text-red-500 animate-pulse' : 'text-emerald-500'}`} />
            </div>
          </div>
          <div>
            <h1 className="text-xs font-black tracking-[0.3em] uppercase flex items-center">
              Agentic <span className="text-blue-500 mx-2">/</span> <span className="text-red-500">Honeypot API</span>
            </h1>
            <div className="flex items-center space-x-3 text-[9px] font-mono text-gray-600 uppercase mt-1">
              <span className="flex items-center text-green-700"><div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></div> ENDPOINT_LIVE</span>
              <span className="text-gray-800">|</span>
              <span className="text-gray-400">SESSION: {session.sessionId}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex bg-[#111] border border-gray-800 rounded-lg p-1 mr-2">
            <button onClick={() => setViewMode('chat')} className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-all flex items-center space-x-1.5 ${viewMode === 'chat' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
              <MessageSquare className="w-3 h-3" />
              <span>Dashboard</span>
            </button>
            <button onClick={() => setViewMode('json')} className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-all flex items-center space-x-1.5 ${viewMode === 'json' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
              <Code className="w-3 h-3" />
              <span>Raw API</span>
            </button>
          </div>
          {session.isScam && session.status !== 'submitted' && (
            <button onClick={submitFinalResult} className="px-4 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 transition-all text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-900/10 flex items-center space-x-2">
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Report Intel</span>
            </button>
          )}
          <button onClick={resetSession} className="p-2 rounded bg-gray-900 border border-gray-800 hover:bg-gray-800 text-gray-500 transition-all">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Sidebar Telemetry */}
        <aside className="w-80 bg-[#050505] border-r border-gray-800 flex flex-col hidden xl:flex">
          <div className="p-6 border-b border-gray-800 bg-[#080808]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em]">Risk Signatures</span>
              <Activity className="w-3.5 h-3.5 text-blue-500/40" />
            </div>
            <div className="h-1.5 w-full bg-gray-900 rounded-full overflow-hidden border border-gray-800/50">
              <div className={`h-full transition-all duration-1000 ${session.isScam ? 'bg-red-600' : 'bg-blue-600'}`} style={{ width: `${session.latestProbability}%` }}></div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin">
            <IntelSection title="Extracted Bank A/Cs" items={session.totalIntel.bankAccounts} color="text-emerald-500" />
            <IntelSection title="UPI Protocols" items={session.totalIntel.upiIds} color="text-sky-500" />
            <IntelSection title="Phishing Nodes" items={session.totalIntel.phishingLinks} color="text-red-500" />
            <IntelSection title="Suspect Phrases" items={session.totalIntel.suspiciousKeywords} color="text-purple-500" />
            
            {reasoning && (
              <div className="p-4 rounded border border-blue-900/20 bg-blue-900/5">
                <div className="flex items-center space-x-2 text-blue-400/70 mb-2">
                  <BrainCircuit className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-black uppercase tracking-widest">Self-Correction Logic</span>
                </div>
                <p className="text-[10px] leading-relaxed text-gray-600 font-medium italic">{reasoning}</p>
              </div>
            )}
          </div>
        </aside>

        {/* Interaction Console */}
        <section className="flex-1 flex flex-col bg-[#020202] relative">
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-12 scrollbar-hide">
            {session.messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-10 group">
                <Terminal className="w-20 h-20 mb-6 text-gray-700" />
                <h3 className="text-xs font-black uppercase tracking-[0.6em] text-gray-600">Awaiting Payload</h3>
                <p className="text-[9px] text-gray-800 uppercase tracking-widest mt-3 font-bold">Mrs. Kapoor Emulator V4 - Listening on /api/v1/message</p>
              </div>
            )}
            
            {session.messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col ${msg.role === 'scammer' ? 'items-start' : 'items-end'}`}>
                <div className={`flex items-center space-x-2 mb-3 px-1 opacity-50 uppercase tracking-[0.2em] font-black text-[9px] ${msg.role === 'scammer' ? 'text-red-500' : 'text-blue-500'}`}>
                   {msg.role === 'scammer' ? <User className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
                   <span>{msg.role === 'scammer' ? 'API_REQUEST' : 'API_RESPONSE'}</span>
                </div>
                
                {viewMode === 'chat' ? (
                  <div className={`max-w-[80%] px-6 py-4 text-sm font-medium shadow-2xl transition-all ${
                      msg.role === 'scammer' 
                        ? 'bg-[#0d0d0d] border border-gray-800 text-gray-200 rounded-2xl rounded-tl-none' 
                        : 'bg-[#111] border border-blue-900/30 text-blue-50 border-r-4 border-r-blue-600 rounded-2xl rounded-tr-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                ) : (
                  <div className="w-full max-w-2xl bg-black border border-gray-800 rounded-xl p-4 font-mono text-[10px] overflow-hidden">
                    <div className="flex items-center justify-between mb-2 border-b border-gray-900 pb-2">
                      <span className="text-gray-500 uppercase tracking-widest font-bold">Raw Payload</span>
                      <span className="text-gray-700">JSON_FORMAT</span>
                    </div>
                    <pre className="text-blue-400 overflow-x-auto p-2 leading-relaxed">
                      {JSON.stringify(msg.role === 'scammer' ? msg.rawRequest : msg.rawResponse, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))}

            {session.status === 'analyzing' && (
              <div className="flex flex-col items-end">
                <div className="px-6 py-4 bg-[#0a0a0a] border border-gray-800 rounded-2xl flex items-center space-x-4 animate-pulse">
                   <div className="flex space-x-1.5">
                     <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></span>
                     <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                     <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-blue-500/60 font-mono">POST /analyze (PENDING...)</span>
                </div>
              </div>
            )}
          </div>

          {/* API Entry Port */}
          <div className="p-8 bg-[#070707] border-t border-gray-800">
            <div className="max-w-5xl mx-auto">
               <div className="relative group">
                <textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); processApiEvent(inputValue); } }}
                  disabled={session.status === 'submitted'}
                  placeholder='Simulate API Request: { "sessionId": "...", "message": { "text": "..." }, ... }'
                  className="w-full bg-black border border-gray-800 rounded-2xl py-6 px-8 focus:ring-1 focus:ring-blue-500/20 outline-none transition-all h-32 text-sm font-medium font-mono text-gray-400 placeholder:text-gray-800"
                />
                <button
                  onClick={() => processApiEvent(inputValue)}
                  disabled={!inputValue.trim() || session.status === 'analyzing' || session.status === 'submitted'}
                  className="absolute right-6 bottom-6 p-4 rounded-xl bg-red-900/10 hover:bg-red-600 border border-red-900/30 text-red-500 hover:text-white transition-all shadow-2xl active:scale-95 flex items-center space-x-3 group"
                >
                  <span className="text-[10px] font-black uppercase tracking-widest hidden sm:block">POST Payload</span>
                  <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              <div className="mt-5 flex items-center justify-between px-2 text-[9px] font-mono text-gray-700 font-bold uppercase tracking-[0.2em]">
                <div className="flex items-center space-x-6">
                   <span className="flex items-center"><Zap className="w-3.5 h-3.5 mr-2 text-yellow-600" /> Agent Autonomous Engagement: Ready</span>
                   <span className="flex items-center"><Shield className="w-3.5 h-3.5 mr-2 text-emerald-900" /> Securing Extraction Port</span>
                </div>
                <span>Honeypot REST Node Simulation</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

const IntelSection: React.FC<{ title: string; items: string[]; color: string }> = ({ title, items, color }) => (
  <div className="animate-in fade-in duration-1000">
    <h3 className={`text-[10px] font-black uppercase mb-3 flex items-center justify-between border-b border-gray-800 pb-2 ${color}`}>
      <span className="tracking-[0.15em]">{title}</span>
      <span className="bg-gray-900 px-2 py-0.5 rounded text-[9px] font-mono text-gray-600">{items.length}</span>
    </h3>
    {items.length === 0 ? (
      <p className="text-[9px] text-gray-800 italic font-black uppercase tracking-widest px-1">Scanning Stream...</p>
    ) : (
      <ul className="space-y-2">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-center space-x-3 p-2.5 bg-[#0a0a0a] border border-gray-800/40 rounded-lg hover:border-blue-500/30 transition-all select-all group cursor-pointer">
            <CheckCircle className={`w-3 h-3 shrink-0 opacity-20 group-hover:opacity-100 ${color}`} />
            <span className="text-[10px] font-mono truncate flex-1 text-gray-500 group-hover:text-gray-300">{item}</span>
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default App;
