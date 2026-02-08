import { Send } from 'lucide-react';
import React, { useState } from 'react';

interface InputAreaProps {
    onSendMessage: (message: string) => void;
    disabled?: boolean;
}

export function InputArea({ onSendMessage, disabled }: InputAreaProps) {
    const [input, setInput] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && !disabled) {
            onSendMessage(input);
            setInput('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="relative mt-2">
            <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter topic for discussion..."
                disabled={disabled}
                className="w-full bg-[#1E1F20] border border-transparent rounded-full px-6 py-4 pr-12 text-sm text-[#E3E3E3] placeholder-[#9aa0a6] focus:outline-none focus:bg-[#28292c] focus:ring-1 focus:ring-[#8AB4F8] transition-all resize-none h-[56px] overflow-hidden hover:bg-[#28292c] shadow-lg"
                style={{ lineHeight: '24px' }}
            />
            <button
                type="submit"
                disabled={!input.trim() || disabled}
                className="absolute right-2 bottom-2 p-2 bg-[#8AB4F8] text-[#131314] rounded-full hover:bg-[#A8C7FA] disabled:bg-[#3c4043] disabled:text-[#9aa0a6] transition-colors shadow-md"
            >
                <Send size={18} />
            </button>
        </form>
    );
}
