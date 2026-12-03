import React, { useState, useEffect, useRef } from 'react';
import { Send, X, ShieldCheck, User, Car } from 'lucide-react';
import { PublicVehicleLookup, ChatMessage } from '../types/index.js';

interface PrivateChatModalProps {
  vehicle: PublicVehicleLookup;
  alertId: string;
  isOpen: boolean;
  onClose: () => void;
  senderRole?: 'stranger' | 'owner';
}

export const PrivateChatModal: React.FC<PrivateChatModalProps> = ({
  vehicle,
  alertId,
  isOpen,
  onClose,
  senderRole = 'stranger'
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [ownerQuickResponse, setOwnerQuickResponse] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/conversations/${alertId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }

      // Alert kontrolü: Sahip yanıtı varsa al
      const alertRes = await fetch(`/api/alerts/${alertId}`);
      if (alertRes.ok) {
        const alertData = await alertRes.json();
        if (alertData.ownerResponse) {
          setOwnerQuickResponse(alertData.ownerResponse);
        }
      }
    } catch {
      // Sessizce geç
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    fetchMessages();
    const interval = setInterval(fetchMessages, 2500);
    return () => clearInterval(interval);
  }, [isOpen, alertId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, ownerQuickResponse]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || isSending) return;

    const content = inputVal.trim();
    setInputVal('');
    setIsSending(true);

    try {
      const res = await fetch('/api/conversations/send-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId,
          content,
          senderRole,
          senderSession: `session_${Date.now()}`
        })
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, data.message]);
      }
    } catch {
      // Ağ hatası
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="relative flex flex-col w-full max-w-lg h-[580px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Üst Bar */}
        <div className="flex items-center justify-between p-4 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-emerald-400">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-plate text-sm font-bold text-white tracking-wider">
                  {vehicle.plateDisplay}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                  Köprü Aktif
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Gizli İki Yönlü Mesajlaşma</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Gizlilik Güvencesi */}
        <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800/80 flex items-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>Bu sohbette telefon numarası veya kimlik paylaşılmaz.</span>
        </div>

        {/* Mesaj Akışı */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3">
          <div className="text-center my-2">
            <span className="inline-block text-[11px] text-slate-500 bg-slate-800/50 px-3 py-1 rounded-full">
              Bildirim araç sahibine iletildi · Canlı kanal hazır
            </span>
          </div>

          {/* Araç Sahibi Hızlı Yanıtı Varsa */}
          {ownerQuickResponse && (
            <div className="flex items-start gap-2.5 max-w-[85%] mr-auto">
              <div className="h-7 w-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-xs">
                🚗
              </div>
              <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl rounded-tl-sm p-3 text-emerald-100 text-sm shadow-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 mb-0.5">
                  Araç Sahibi Hızlı Yanıtı
                </p>
                <p className="font-medium text-emerald-200">{ownerQuickResponse}</p>
              </div>
            </div>
          )}

          {messages.map(msg => {
            const isMe =
              (senderRole === 'stranger' && msg.senderRole === 'stranger') ||
              (senderRole === 'owner' && msg.senderRole === 'owner');

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2 max-w-[85%] ${
                  isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div
                  className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                    isMe
                      ? 'bg-slate-700 text-white'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {isMe ? <User className="h-3.5 w-3.5" /> : <Car className="h-3.5 w-3.5" />}
                </div>

                <div
                  className={`rounded-2xl p-3 text-sm shadow-sm ${
                    isMe
                      ? 'bg-emerald-600 text-white rounded-tr-sm'
                      : 'bg-slate-800 text-slate-200 rounded-tl-sm border border-slate-700'
                  }`}
                >
                  <p className="text-xs font-medium opacity-70 mb-0.5">
                    {isMe ? 'Siz' : msg.senderRole === 'owner' ? 'Araç Sahibi' : 'Civardaki Sürücü'}
                  </p>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Mesaj Gönderme Çubuğu */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 bg-slate-950 border-t border-slate-800 shrink-0 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            placeholder="Gizli mesajınızı yazın..."
            maxLength={300}
            className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 transition-colors"
          />

          <button
            type="submit"
            disabled={!inputVal.trim() || isSending}
            className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-emerald-700/20"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
